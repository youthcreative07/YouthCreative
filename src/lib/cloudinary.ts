const viteEnv = typeof import.meta !== 'undefined' ? import.meta.env : undefined;

const cloudinaryCloudName = String(
  viteEnv?.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    viteEnv?.VITE_CLOUDINARY_CLOUD_NAME ||
    ''
).trim();

const cloudinaryUploadPreset = String(
  viteEnv?.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
    viteEnv?.VITE_CLOUDINARY_UPLOAD_PRESET ||
    ''
).trim();

export const isCloudinaryConfigured = Boolean(cloudinaryCloudName && cloudinaryUploadPreset);

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '169.254.169.254' ||
    host.endsWith('.local')
  ) {
    return true;
  }
  const parts = host.split('.').map((p) => Number(p));
  if (parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    const [a, b] = parts;
    if (a === 10 || a === 127) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

export function isValidRemoteImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function sanitizeFolderSlug(slug?: string): string {
  const clean = String(slug || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return clean || 'general';
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Gagal membaca file gambar.'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export interface EventMediaAuthContext {
  clientToken?: string;
  supabaseAccessToken?: string;
  eventId?: string;
  slug?: string;
  replaceUrl?: string;
}

export async function uploadImageToCloudinary(
  file: File,
  authCtx?: EventMediaAuthContext
): Promise<{ url?: string; error?: string; notConfigured?: boolean }> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return { error: 'Format file hanya mendukung JPG, PNG, atau WebP (SVG tidak diizinkan).' };
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return { error: 'Ukuran gambar maksimal 5 MB.' };
  }

  const bearer = authCtx?.clientToken || authCtx?.supabaseAccessToken;

  // Prefer server-authenticated signed upload locked to event folder
  if (bearer) {
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await fetch('/api/client/media/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearer}`,
        },
        body: JSON.stringify({
          dataBase64,
          mimeType: file.type,
          ...(authCtx?.eventId ? { eventId: authCtx.eventId } : {}),
          ...(authCtx?.replaceUrl ? { replaceUrl: authCtx.replaceUrl } : {}),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        url?: string;
        error?: string;
        unconfigured?: boolean;
      } | null;

      if (res.ok && data?.url && isValidRemoteImageUrl(data.url)) {
        return { url: data.url };
      }
      if (!data?.unconfigured) {
        return { error: data?.error || 'Gagal mengunggah gambar melalui server.' };
      }
    } catch {
      return { error: 'Koneksi ke server unggah gambar gagal. Coba lagi.' };
    }
  }

  if (!isCloudinaryConfigured) {
    return {
      notConfigured: true,
      error:
        'Cloudinary belum dikonfigurasi di server. Atur CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET.',
    };
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', cloudinaryUploadPreset);
  formData.append('folder', `youthcreative/events/${sanitizeFolderSlug(authCtx?.slug)}`);

  try {
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinaryCloudName)}/image/upload`;
    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });
    const data = (await res.json().catch(() => null)) as
      | { secure_url?: string; url?: string; error?: { message?: string } }
      | null;

    const uploadedUrl = data?.secure_url || '';
    if (!res.ok || !isValidRemoteImageUrl(uploadedUrl)) {
      return {
        error: data?.error?.message || 'Gagal mengunggah gambar ke Cloudinary.',
      };
    }

    return { url: uploadedUrl };
  } catch {
    return { error: 'Koneksi ke server Cloudinary gagal. Coba lagi.' };
  }
}

export async function deleteEventImageViaApi(
  url: string,
  authCtx: EventMediaAuthContext
): Promise<{ ok: boolean; unconfigured?: boolean; error?: string }> {
  const bearer = authCtx.clientToken || authCtx.supabaseAccessToken;
  if (!bearer || !url.trim()) {
    return { ok: false, unconfigured: true };
  }
  try {
    const res = await fetch('/api/client/media', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bearer}`,
      },
      body: JSON.stringify({
        url: url.trim(),
        ...(authCtx.eventId ? { eventId: authCtx.eventId } : {}),
      }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      unconfigured?: boolean;
      error?: string;
    } | null;
    if (!res.ok) {
      return {
        ok: false,
        unconfigured: Boolean(data?.unconfigured),
        error: data?.error || 'Gagal menghapus file media di Cloudinary.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal menghubungi server untuk menghapus file.' };
  }
}
