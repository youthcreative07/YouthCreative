import { supabase } from './supabase';

const viteEnv = typeof import.meta !== 'undefined' ? import.meta.env : undefined;

const cloudinaryCloudName = String(
  viteEnv?.VITE_CLOUDINARY_CLOUD_NAME ||
    viteEnv?.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    ''
).trim();

const cloudinaryUploadPreset = String(
  viteEnv?.VITE_CLOUDINARY_UPLOAD_PRESET ||
    viteEnv?.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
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

export interface CloudinarySignaturePayload {
  cloudName: string;
  apiKey: string;
  timestamp: string;
  signature: string;
  folder: string;
  allowedFormats: string;
}

export function buildSignedCloudinaryUploadFields(
  sig: CloudinarySignaturePayload
): Record<string, string> {
  return {
    api_key: sig.apiKey,
    timestamp: sig.timestamp,
    folder: sig.folder,
    allowed_formats: sig.allowedFormats,
    signature: sig.signature,
  };
}

function fileToBase64(file: Blob): Promise<string> {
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

function readBlobAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

async function optimizeImageBlobForUpload(
  file: File,
  maxDimension = 2048
): Promise<{ blob: Blob; mimeType: string; fileName: string }> {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    file.type === 'image/svg+xml' ||
    (file.size <= 450 * 1024 && maxDimension >= 1600)
  ) {
    return {
      blob: file,
      mimeType: file.type,
      fileName: file.name || 'upload.jpg',
    };
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const longest = Math.max(img.width, img.height);
        const scale = longest > 0 ? Math.min(1, maxDimension / longest) : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, mimeType: file.type, fileName: file.name || 'upload.jpg' });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const preferredMime =
          file.type === 'image/png' ? 'image/webp' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
        canvas.toBlob(
          (outBlob) => {
            URL.revokeObjectURL(objectUrl);
            if (!outBlob || outBlob.size >= file.size) {
              resolve({ blob: file, mimeType: file.type, fileName: file.name || 'upload.jpg' });
              return;
            }
            const ext = outBlob.type === 'image/webp' ? 'webp' : outBlob.type === 'image/png' ? 'png' : 'jpg';
            resolve({
              blob: outBlob,
              mimeType: outBlob.type || preferredMime,
              fileName: `upload.${ext}`,
            });
          },
          preferredMime,
          0.88
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ blob: file, mimeType: file.type, fileName: file.name || 'upload.jpg' });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ blob: file, mimeType: file.type, fileName: file.name || 'upload.jpg' });
    };
    img.src = objectUrl;
  });
}

export interface EventMediaAuthContext {
  clientToken?: string;
  supabaseAccessToken?: string;
  adminToken?: string;
  eventId?: string;
  slug?: string;
  kelolaSlug?: string;
  kelolaKey?: string;
  scope?: 'studio' | 'event';
  replaceUrl?: string;
  maxDimension?: number;
}

async function resolveBearerToken(authCtx?: EventMediaAuthContext): Promise<string> {
  const explicit =
    authCtx?.clientToken?.trim() ||
    authCtx?.supabaseAccessToken?.trim() ||
    authCtx?.adminToken?.trim();
  if (explicit) return explicit;
  if (supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      const jwt = data?.session?.access_token;
      if (jwt) return jwt;
    } catch {
      // ignore
    }
  }
  return '';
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

  const optimized = await optimizeImageBlobForUpload(file, authCtx?.maxDimension ?? 2048);
  const bearer = await resolveBearerToken(authCtx);
  const scope = authCtx?.scope ?? (authCtx?.eventId || authCtx?.kelolaKey ? 'event' : 'studio');

  // 1. Preferred: Server-signed direct upload to Cloudinary CDN (bypasses Vercel 4.5MB limit & hides secret)
  if (bearer || (authCtx?.kelolaSlug && authCtx?.kelolaKey)) {
    try {
      const sigHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (bearer) sigHeaders.Authorization = `Bearer ${bearer}`;
      const sigRes = await fetch('/api/media/signature', {
        method: 'POST',
        headers: sigHeaders,
        body: JSON.stringify({
          scope,
          ...(authCtx?.eventId ? { eventId: authCtx.eventId } : {}),
          ...(authCtx?.slug ? { slug: authCtx.slug } : {}),
          ...(authCtx?.kelolaSlug ? { kelolaSlug: authCtx.kelolaSlug } : {}),
          ...(authCtx?.kelolaKey ? { kelolaKey: authCtx.kelolaKey } : {}),
        }),
      });
      const sigData = (await sigRes.json().catch(() => null)) as
        | (Partial<CloudinarySignaturePayload> & {
            ok?: boolean;
            error?: string;
            unconfigured?: boolean;
          })
        | null;

      if (
        sigRes.ok &&
        sigData?.ok &&
        sigData.cloudName &&
        sigData.apiKey &&
        sigData.timestamp &&
        sigData.signature &&
        sigData.folder &&
        sigData.allowedFormats
      ) {
        const directForm = new FormData();
        directForm.append('file', optimized.blob, optimized.fileName);
        const signedFields = buildSignedCloudinaryUploadFields({
          cloudName: sigData.cloudName,
          apiKey: sigData.apiKey,
          timestamp: sigData.timestamp,
          signature: sigData.signature,
          folder: sigData.folder,
          allowedFormats: sigData.allowedFormats,
        });
        for (const [k, v] of Object.entries(signedFields)) {
          directForm.append(k, v);
        }

        const cloudEndpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(sigData.cloudName)}/image/upload`;
        const upRes = await fetch(cloudEndpoint, { method: 'POST', body: directForm });
        const upData = (await upRes.json().catch(() => null)) as
          | { secure_url?: string; error?: { message?: string } }
          | null;
        const uploadedUrl = upData?.secure_url || '';
        if (upRes.ok && isValidRemoteImageUrl(uploadedUrl)) {
          if (authCtx?.replaceUrl && bearer && authCtx?.eventId) {
            void deleteEventImageViaApi(authCtx.replaceUrl, {
              ...authCtx,
              ...(authCtx.clientToken ? {} : { supabaseAccessToken: bearer }),
            });
          }
          return { url: uploadedUrl };
        }
        return {
          error: upData?.error?.message || 'Gagal mengunggah gambar ke Cloudinary.',
        };
      }

      if (sigRes.status !== 404 && sigRes.status !== 503 && !sigData?.unconfigured) {
        // Explicit auth/validation error from server
        if (sigRes.status === 401 || sigRes.status === 403 || sigRes.status === 429) {
          return { error: sigData?.error || 'Sesi tidak diizinkan untuk mengunggah gambar.' };
        }
      }
    } catch {
      // Fall through to unsigned or proxy fallback below
    }
  }

  // 2. Fallback: Proxy upload through /api/client/media/upload for smaller event images (<= 3 MB)
  if (bearer && scope === 'event' && optimized.blob.size <= 3 * 1024 * 1024) {
    try {
      const dataBase64 = await fileToBase64(optimized.blob);
      const res = await fetch('/api/client/media/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearer}`,
        },
        body: JSON.stringify({
          dataBase64,
          mimeType: optimized.mimeType,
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
      if (!data?.unconfigured && !isCloudinaryConfigured) {
        return { error: data?.error || 'Gagal mengunggah gambar melalui server.' };
      }
    } catch {
      if (!isCloudinaryConfigured) {
        return { error: 'Koneksi ke server unggah gambar gagal. Coba lagi.' };
      }
    }
  }

  // 3. Unsigned client preset upload fallback when configured
  if (!isCloudinaryConfigured) {
    return {
      notConfigured: true,
      error:
        'Cloudinary belum dikonfigurasi di server. Atur CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET (atau VITE_CLOUDINARY_CLOUD_NAME + VITE_CLOUDINARY_UPLOAD_PRESET).',
    };
  }

  const formData = new FormData();
  formData.append('file', optimized.blob, optimized.fileName);
  formData.append('upload_preset', cloudinaryUploadPreset);
  const folderPath =
    scope === 'studio'
      ? 'youthcreative/studio'
      : `youthcreative/events/${sanitizeFolderSlug(authCtx?.slug)}`;
  formData.append('folder', folderPath);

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

export async function uploadStudioImageWithFallback(
  file: File,
  options?: {
    maxDimension?: number;
    allowSvgLocal?: boolean;
    slug?: string;
    scope?: 'studio' | 'event';
  }
): Promise<{ url?: string; source?: 'cloudinary' | 'local'; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Pilih file gambar (JPG, PNG, atau WebP).' };
  }

  if (file.type === 'image/svg+xml') {
    if (!options?.allowSvgLocal) {
      return { error: 'Format file hanya mendukung JPG, PNG, atau WebP.' };
    }
    try {
      const dataUrl = await readBlobAsDataUrl(file);
      return { url: dataUrl, source: 'local' };
    } catch {
      return { error: 'Gagal membaca file logo SVG.' };
    }
  }

  const maxDim = options?.maxDimension ?? 2048;
  const uploaded = await uploadImageToCloudinary(file, {
    scope: options?.scope ?? 'studio',
    slug: options?.slug,
    maxDimension: maxDim,
  });

  if (uploaded.url) {
    return { url: uploaded.url, source: 'cloudinary' };
  }

  if (uploaded.notConfigured) {
    const optimized = await optimizeImageBlobForUpload(file, Math.min(maxDim, 1200));
    try {
      const dataUrl = await readBlobAsDataUrl(optimized.blob);
      return { url: dataUrl, source: 'local' };
    } catch {
      return { error: 'Gagal membaca file gambar.' };
    }
  }

  return { error: uploaded.error || 'Gagal mengunggah gambar ke Cloudinary.' };
}

export async function deleteEventImageViaApi(
  url: string,
  authCtx: EventMediaAuthContext
): Promise<{ ok: boolean; unconfigured?: boolean; error?: string }> {
  const bearer = await resolveBearerToken(authCtx);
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
