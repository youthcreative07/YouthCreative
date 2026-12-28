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

export function isValidRemoteImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function uploadImageToCloudinary(
  file: File
): Promise<{ url?: string; error?: string; notConfigured?: boolean }> {
  if (!isCloudinaryConfigured) {
    return {
      notConfigured: true,
      error:
        'Cloudinary belum dikonfigurasi. Tempel URL gambar Cloudinary secara manual atau atur NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME & NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.',
    };
  }

  if (!file.type.startsWith('image/')) {
    return { error: 'Format file harus berupa gambar (JPG, PNG, WebP).' };
  }

  if (file.size > 10 * 1024 * 1024) {
    return { error: 'Ukuran gambar maksimal 10 MB.' };
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', cloudinaryUploadPreset);

  try {
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinaryCloudName)}/image/upload`;
    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });
    const data = (await res.json().catch(() => null)) as
      | { secure_url?: string; url?: string; error?: { message?: string } }
      | null;

    const uploadedUrl = data?.secure_url || data?.url || '';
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
