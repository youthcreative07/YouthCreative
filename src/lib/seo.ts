export const DEFAULT_SITE_URL = 'https://youthcreative.my.id';

export const PUBLIC_SITEMAP_ROUTES = ['/', '/catalog'] as const;

export const PRIVATE_DISALLOW_PATHS = [
  '/client-admin',
  '/manage',
  '/dashboard',
  '/admin',
  '/api',
] as const;

export interface SeoMetadataPayload {
  title: string;
  description: string;
  url: string;
  siteName: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  robots: string;
  twitterCard: 'summary_large_image';
}

export function normalizeSiteUrl(rawUrl?: string | null): string {
  const candidate = String(rawUrl ?? '').trim().replace(/\/+$/, '');
  if (!candidate) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fallback to canonical domain
  }
  return DEFAULT_SITE_URL;
}

export function getClientSiteUrl(): string {
  const envUrl =
    import.meta.env.NEXT_PUBLIC_SITE_URL ||
    import.meta.env.VITE_SITE_URL ||
    '';
  if (envUrl.trim()) {
    return normalizeSiteUrl(envUrl);
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return normalizeSiteUrl(window.location.origin);
  }
  return DEFAULT_SITE_URL;
}

export function isPrivateNoindexRoute(pathname: string): boolean {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (
    clean === '/client-admin' ||
    clean.startsWith('/client-admin/') ||
    clean === '/manage' ||
    clean.startsWith('/manage/') ||
    clean === '/dashboard' ||
    clean.startsWith('/dashboard/') ||
    clean === '/admin' ||
    clean.startsWith('/admin/') ||
    /^\/[^/]+\/kelola$/.test(clean)
  ) {
    return true;
  }
  return false;
}

export function formatCloudinaryOgImage(rawUrl?: string | null, siteUrl?: string): string {
  const baseUrl = normalizeSiteUrl(siteUrl);
  const fallback = `${baseUrl}/og-default.jpg`;
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `${baseUrl}${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return fallback;
    }
  } catch {
    return fallback;
  }

  const transformation = '/upload/f_jpg,q_auto,w_1200,h_630,c_fill/';
  if (trimmed.includes('/upload/')) {
    if (trimmed.includes(transformation)) {
      return trimmed;
    }
    return trimmed.replace('/upload/', transformation);
  }

  return trimmed;
}

export function buildPublicHomeSeoMetadata(
  pathname: string,
  siteUrl?: string
): SeoMetadataPayload {
  const baseUrl = normalizeSiteUrl(siteUrl);
  const isCatalog = pathname === '/catalog';
  const url = `${baseUrl}${isCatalog ? '/catalog' : '/'}`;
  const title = isCatalog
    ? 'Katalog Tema Undangan Digital — YouthCreative'
    : 'YouthCreative — Undangan Pernikahan Digital Elegan';
  const description = isCatalog
    ? 'Jelajahi koleksi tema undangan pernikahan digital editorial dan interaktif dengan paket Sora, Dalkom, dan Kintsugi dari YouthCreative.'
    : 'Studio undangan pernikahan digital modern, elegan, dan responsif dengan katalog tema interaktif, RSVP real-time, serta galeri momen.';

  return {
    title,
    description,
    url,
    siteName: 'YouthCreative',
    image: `${baseUrl}/og-default.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    robots: 'index, follow',
    twitterCard: 'summary_large_image',
  };
}

export function buildInvitationSeoMetadata(params: {
  slug: string;
  coupleNames?: string | null;
  venueName?: string | null;
  coverImageUrl?: string | null;
  guestName?: string | null;
  siteUrl?: string;
}): SeoMetadataPayload {
  const baseUrl = normalizeSiteUrl(params.siteUrl);
  const cleanSlug = String(params.slug ?? '').replace(/^\/+/, '');
  const couple = String(params.coupleNames ?? '').trim() || 'Mempelai';
  const venue = String(params.venueName ?? '').trim();
  const guest = String(params.guestName ?? '').trim();

  const title = `Undangan Pernikahan ${couple} — YouthCreative`;
  const venueSuffix = venue ? ` di ${venue}` : '';
  const description = guest
    ? `Kepada Yth. ${guest} — Anda diundang ke pernikahan ${couple}${venueSuffix}. Buka undangan digital untuk detail acara dan konfirmasi kehadiran.`
    : `Anda diundang ke pernikahan ${couple}${venueSuffix}. Buka undangan digital untuk melihat detail acara, galeri momen, dan konfirmasi kehadiran.`;

  const encodedTo = guest ? `?to=${encodeURIComponent(guest)}` : '';
  const url = `${baseUrl}/${encodeURIComponent(cleanSlug)}${encodedTo}`;

  return {
    title,
    description,
    url,
    siteName: 'YouthCreative',
    image: formatCloudinaryOgImage(params.coverImageUrl, baseUrl),
    imageWidth: 1200,
    imageHeight: 630,
    robots: 'index, follow',
    twitterCard: 'summary_large_image',
  };
}

export function buildPrivateSeoMetadata(pathname: string, siteUrl?: string): SeoMetadataPayload {
  const baseUrl = normalizeSiteUrl(siteUrl);
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const isOwner = cleanPath.startsWith('/dashboard') || cleanPath.startsWith('/admin');
  const title = isOwner
    ? 'Dashboard Owner — YouthCreative'
    : 'Client Portal — YouthCreative';

  return {
    title,
    description: 'Area privat pengelolaan undangan dan daftar tamu YouthCreative.',
    url: `${baseUrl}${cleanPath}`,
    siteName: 'YouthCreative',
    image: `${baseUrl}/og-default.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    robots: 'noindex, nofollow, nocache',
    twitterCard: 'summary_large_image',
  };
}
