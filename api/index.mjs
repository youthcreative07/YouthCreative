import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { createClient } from '@supabase/supabase-js';

const IS_VERCEL = Boolean(process.env.VERCEL);

// Safe confined storage directory for the first-run claimed scrypt password hash.
// On Vercel Serverless (/var/task is read-only), use confined os.tmpdir().
const DATA_DIR = IS_VERCEL
  ? path.resolve(os.tmpdir(), 'youthcreative-data')
  : path.resolve(process.cwd(), 'data');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
if (!AUTH_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid auth storage path configuration.');
}

// Signing key strictly in process.env or ephemeral in-memory random bytes (never committed or stored)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 10;

// Active server-side session & revocation registries
const activeSessions = new Map();
const revokedSessions = new Set();
const rateLimitMap = new Map();

if (!IS_VERCEL) {
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [jti, rec] of activeSessions.entries()) {
      if (rec.exp <= now) activeSessions.delete(jti);
    }
    for (const [ip, entry] of rateLimitMap.entries()) {
      if (entry.resetAt <= now) rateLimitMap.delete(ip);
    }
  }, 5 * 60 * 1000);
  cleanupTimer.unref();
}

function getEnvAdminPassword() {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

function getEnvAdminEmail() {
  return (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
}

function readStoredCredential() {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      typeof parsed.email === 'string'
    ) {
      return {
        email: parsed.email,
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function hashPassword(password, existingSalt) {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordAgainstHash(password, salt, expectedHashHex) {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyStringsTimingSafe(a, b) {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function isValidEmail(email) {
  if (!email) return true;
  if (email.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function createSignedToken(email) {
  const jti = crypto.randomBytes(24).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  const payloadB64 = Buffer.from(JSON.stringify({ jti, email, exp }), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  activeSessions.set(jti, { jti, email, exp });
  return { token: `${payloadB64}.${sigB64}`, exp };
}

function verifyBearerToken(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  if (!verifyStringsTimingSafe(sigB64, expectedSigB64)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (
      typeof payload.jti !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (payload.exp <= Date.now()) {
      activeSessions.delete(payload.jti);
      return null;
    }
    if (revokedSessions.has(payload.jti)) {
      return null;
    }
    if (!IS_VERCEL) {
      const stored = activeSessions.get(payload.jti);
      if (!stored || stored.exp <= Date.now()) return null;
      return stored;
    }
    return { jti: payload.jti, email: payload.email, exp: payload.exp };
  } catch {
    return null;
  }
}

const DEFAULT_SITE_URL = 'https://youthcreative.id';

function getServerSupabase() {
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!rawUrl || !serviceKey || rawUrl.includes('your-project.supabase.co')) {
    return null;
  }
  return createClient(rawUrl, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function getPublicReadSupabase() {
  const serviceClient = getServerSupabase();
  if (serviceClient) return serviceClient;

  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!rawUrl || !anonKey || rawUrl.includes('your-project.supabase.co')) {
    return null;
  }
  return createClient(rawUrl, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getConfiguredSiteUrl() {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || process.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fallback to default site URL
  }
  return DEFAULT_SITE_URL;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isPrivateNoindexPath(pathname) {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  return (
    clean === '/client-admin' ||
    clean.startsWith('/client-admin/') ||
    clean === '/manage' ||
    clean.startsWith('/manage/') ||
    clean === '/dashboard' ||
    clean.startsWith('/dashboard/') ||
    clean === '/admin' ||
    clean.startsWith('/admin/') ||
    /^\/[^/]+\/kelola$/.test(clean)
  );
}

export function formatCloudinaryOgImage(rawUrl, siteUrl = getConfiguredSiteUrl()) {
  const fallback = `${siteUrl}/og-default.jpg`;
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `${siteUrl}${trimmed}`;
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

export function buildRobotsTxt(siteUrl = getConfiguredSiteUrl()) {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /client-admin',
    'Disallow: /manage',
    'Disallow: /dashboard',
    'Disallow: /admin',
    'Disallow: /api',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(siteUrl = getConfiguredSiteUrl()) {
  const lastMod = new Date().toISOString().split('T')[0];
  const entries = [
    { loc: `${siteUrl}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${siteUrl}/catalog`, changefreq: 'weekly', priority: '0.9' },
  ];

  const urlNodes = entries
    .map(
      (item) => `  <url>
    <loc>${escapeHtml(item.loc)}</loc>
    <lastmod>${lastMod}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;
}

function extractCoupleNamesFromRow(row) {
  if (!row || typeof row !== 'object') return 'Mempelai';
  if (typeof row.couple_names === 'string' && row.couple_names.trim()) {
    return row.couple_names.trim();
  }
  if (typeof row.couple_title === 'string' && row.couple_title.trim()) {
    return row.couple_title.trim();
  }
  const groom = typeof row.groom_nickname === 'string' ? row.groom_nickname.trim() : '';
  const bride = typeof row.bride_nickname === 'string' ? row.bride_nickname.trim() : '';
  if (groom && bride) return `${groom} & ${bride}`;
  return groom || bride || 'Mempelai';
}

function extractCoverImageFromRow(row) {
  if (!row || typeof row !== 'object') return '';
  if (typeof row.cover_image_url === 'string' && row.cover_image_url.trim()) {
    return row.cover_image_url.trim();
  }
  if (row.invitation_data && typeof row.invitation_data.heroPhoto === 'string' && row.invitation_data.heroPhoto.trim()) {
    return row.invitation_data.heroPhoto.trim();
  }
  if (Array.isArray(row.gallery_urls) && typeof row.gallery_urls[0] === 'string' && row.gallery_urls[0].trim()) {
    return row.gallery_urls[0].trim();
  }
  return '';
}

export async function resolveDynamicSeoMetadata(rawPath, guestParam = '') {
  const siteUrl = getConfiguredSiteUrl();
  const cleanPath = String(rawPath || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const guestName = String(guestParam || '').trim().slice(0, 100);

  if (isPrivateNoindexPath(cleanPath)) {
    const isOwner = cleanPath.startsWith('/dashboard') || cleanPath.startsWith('/admin');
    return {
      isPrivate: true,
      title: isOwner ? 'Dashboard Owner — YouthCreative' : 'Client Portal — YouthCreative',
      description: 'Area privat pengelolaan undangan dan daftar tamu YouthCreative.',
      url: `${siteUrl}${cleanPath}`,
      siteName: 'YouthCreative',
      image: `${siteUrl}/og-default.jpg`,
      imageWidth: 1200,
      imageHeight: 630,
      robots: 'noindex, nofollow, nocache',
    };
  }

  if (cleanPath === '/' || cleanPath === '/catalog') {
    const isCatalog = cleanPath === '/catalog';
    return {
      isPrivate: false,
      title: isCatalog
        ? 'Katalog Tema Undangan Digital — YouthCreative'
        : 'YouthCreative — Undangan Pernikahan Digital Elegan',
      description: isCatalog
        ? 'Jelajahi koleksi tema undangan pernikahan digital editorial dan interaktif dengan paket Sora, Dalkom, dan Kintsugi dari YouthCreative.'
        : 'Studio undangan pernikahan digital modern, elegan, dan responsif dengan katalog tema interaktif, RSVP real-time, serta galeri momen.',
      url: `${siteUrl}${isCatalog ? '/catalog' : '/'}`,
      siteName: 'YouthCreative',
      image: `${siteUrl}/og-default.jpg`,
      imageWidth: 1200,
      imageHeight: 630,
      robots: 'index, follow',
    };
  }

  let slug = cleanPath.slice(1);
  try {
    slug = decodeURIComponent(slug);
  } catch {
    // keep raw slug
  }

  let coupleNames = '';
  let venueName = '';
  let coverImageUrl = '';

  const supabasePublic = getPublicReadSupabase();
  if (supabasePublic && slug && !slug.includes('/')) {
    try {
      const { data: eventRow } = await supabasePublic
        .from('events')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'Live')
        .maybeSingle();

      if (eventRow) {
        coupleNames = extractCoupleNamesFromRow(eventRow);
        venueName = typeof eventRow.venue_name === 'string' ? eventRow.venue_name.trim() : '';
        coverImageUrl = extractCoverImageFromRow(eventRow);
      }
    } catch {
      // Non-fatal fallback to default metadata
    }
  }

  if (!coupleNames) {
    const formattedSlug = slug
      .split('-')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' & ');
    coupleNames = formattedSlug || 'Mempelai';
  }

  const title = `Undangan Pernikahan ${coupleNames} — YouthCreative`;
  const venueSuffix = venueName ? ` di ${venueName}` : '';
  const description = guestName
    ? `Kepada Yth. ${guestName} — Anda diundang ke pernikahan ${coupleNames}${venueSuffix}. Buka undangan digital untuk detail acara dan konfirmasi kehadiran.`
    : `Anda diundang ke pernikahan ${coupleNames}${venueSuffix}. Buka undangan digital untuk melihat detail acara, galeri momen, dan konfirmasi kehadiran.`;

  const qs = guestName ? `?to=${encodeURIComponent(guestName)}` : '';
  return {
    isPrivate: false,
    title,
    description,
    url: `${siteUrl}/${encodeURIComponent(slug)}${qs}`,
    siteName: 'YouthCreative',
    image: formatCloudinaryOgImage(coverImageUrl, siteUrl),
    imageWidth: 1200,
    imageHeight: 630,
    robots: 'index, follow',
  };
}

export function injectSeoMetadataIntoHtml(html, seo) {
  const safeTitle = escapeHtml(seo.title);
  const safeDesc = escapeHtml(seo.description);
  const safeUrl = escapeHtml(seo.url);
  const safeSiteName = escapeHtml(seo.siteName || 'YouthCreative');
  const safeImage = escapeHtml(seo.image);
  const safeRobots = escapeHtml(seo.robots);

  const seoHeadBlock = [
    `<!-- SEO_META_START -->`,
    `    <title>${safeTitle}</title>`,
    `    <meta name="description" content="${safeDesc}" />`,
    `    <meta name="robots" content="${safeRobots}" />`,
    `    <link rel="canonical" href="${safeUrl}" />`,
    `    <meta property="og:type" content="website" />`,
    `    <meta property="og:site_name" content="${safeSiteName}" />`,
    `    <meta property="og:title" content="${safeTitle}" />`,
    `    <meta property="og:description" content="${safeDesc}" />`,
    `    <meta property="og:url" content="${safeUrl}" />`,
    `    <meta property="og:image" content="${safeImage}" />`,
    `    <meta property="og:image:width" content="${Number(seo.imageWidth) || 1200}" />`,
    `    <meta property="og:image:height" content="${Number(seo.imageHeight) || 630}" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${safeTitle}" />`,
    `    <meta name="twitter:description" content="${safeDesc}" />`,
    `    <meta name="twitter:image" content="${safeImage}" />`,
    `    <!-- SEO_META_END -->`,
  ].join('\n');

  if (html.includes('<!-- SEO_META_START -->') && html.includes('<!-- SEO_META_END -->')) {
    return html.replace(/<!-- SEO_META_START -->[\s\S]*?<!-- SEO_META_END -->/, seoHeadBlock);
  }

  return html.replace(/<title>[\s\S]*?<\/title>/i, seoHeadBlock);
}

export function renderCrawlerOgHtml(seo) {
  const safeTitle = escapeHtml(seo.title);
  const safeDesc = escapeHtml(seo.description);
  const safeUrl = escapeHtml(seo.url);
  const safeSiteName = escapeHtml(seo.siteName || 'YouthCreative');
  const safeImage = escapeHtml(seo.image);
  const safeRobots = escapeHtml(seo.robots);

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta name="robots" content="${safeRobots}" />
    <link rel="canonical" href="${safeUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${safeSiteName}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:width" content="${Number(seo.imageWidth) || 1200}" />
    <meta property="og:image:height" content="${Number(seo.imageHeight) || 630}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />
  </head>
  <body>
    <main>
      <h1>${safeTitle}</h1>
      <p>${safeDesc}</p>
    </main>
  </body>
</html>`;
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value ?? ''), 'utf8').digest('hex');
}

function createClientSessionToken(eventId, slug, accessToken) {
  const jti = crypto.randomBytes(24).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  const tokenDigest = sha256Hex(accessToken);
  const payloadB64 = Buffer.from(
    JSON.stringify({ type: 'client', jti, eventId: String(eventId), slug: String(slug), tokenDigest, exp }),
    'utf8'
  ).toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return { clientToken: `${payloadB64}.${sigB64}`, expiresAt: exp };
}

function verifyClientBearerToken(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  if (!verifyStringsTimingSafe(sigB64, expectedSigB64)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (
      payload.type !== 'client' ||
      typeof payload.eventId !== 'string' ||
      typeof payload.slug !== 'string' ||
      typeof payload.tokenDigest !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (payload.exp <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

async function resolveAuthorizedClientEvent(req, res) {
  const supabaseAdmin = getServerSupabase();
  if (!supabaseAdmin) {
    res.status(503).json({
      unconfigured: true,
      error: 'Konfigurasi server Supabase belum tersedia.',
    });
    return null;
  }

  const session = verifyClientBearerToken(req.headers.authorization);
  if (!session) {
    res.status(401).json({ error: 'Sesi Magic Link tidak valid atau telah berakhir.' });
    return null;
  }

  const { data: eventRow, error } = await supabaseAdmin
    .from('events')
    .select('*')
    .eq('id', session.eventId)
    .maybeSingle();

  if (error || !eventRow || eventRow.token_enabled !== true || !eventRow.access_token) {
    res.status(401).json({ error: 'Tautan akses pribadi telah dinonaktifkan oleh admin.' });
    return null;
  }

  if (!verifyStringsTimingSafe(sha256Hex(eventRow.access_token), session.tokenDigest)) {
    res.status(401).json({ error: 'Token akses telah di-reset. Gunakan tautan terbaru dari admin.' });
    return null;
  }

  return { supabaseAdmin, session, eventRow };
}

function sanitizeEventForClient(eventRow) {
  if (!eventRow || typeof eventRow !== 'object') return null;
  const copy = { ...eventRow };
  delete copy.access_token;
  return copy;
}

function isValidRemoteHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function checkRateLimit(req) {
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedAttempt(req) {
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearRateLimit(req) {
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  rateLimitMap.delete(key);
}

function writeCredentialAtomic(cred, allowOverwrite) {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  const serialized = JSON.stringify(cred, null, 2);
  if (!allowOverwrite) {
    // Exclusive create prevents first-run setup race conditions
    fs.writeFileSync(AUTH_FILE, serialized, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    return;
  }
  const tmpFile = path.resolve(DATA_DIR, `admin-auth.${crypto.randomBytes(6).toString('hex')}.tmp`);
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path.');
  }
  fs.writeFileSync(tmpFile, serialized, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, AUTH_FILE);
}

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Restore original /api/... path when rewritten by Vercel to /api?__vercel_path=...
  app.use((req, _res, next) => {
    if (req.url) {
      try {
        const parsedUrl = new URL(req.url, 'http://localhost');
        const rawPath = parsedUrl.searchParams.get('__vercel_path');
        if (rawPath) {
          const cleanSubpath = rawPath.replace(/^\/+/, '');
          if (/^[a-zA-Z0-9/_-]+$/.test(cleanSubpath) && !cleanSubpath.includes('..')) {
            parsedUrl.searchParams.delete('__vercel_path');
            const qs = parsedUrl.searchParams.toString();
            req.url = `/api/${cleanSubpath}${qs ? `?${qs}` : ''}`;
          }
        }
      } catch {
        // Ignore malformed URL
      }
    }
    next();
  });

  const jsonParser = express.json({ limit: '16kb' });
  app.use((req, res, next) => {
    if (req.body !== undefined && req.readableEnded) {
      next();
      return;
    }
    jsonParser(req, res, next);
  });

  // Security headers suitable for standalone & embedded iframe usage
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get(['/robots.txt', '/api/robots'], (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt());
  });

  app.get(['/sitemap.xml', '/api/sitemap'], (_req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildSitemapXml());
  });

  app.get('/api/og', async (req, res) => {
    const rawPath =
      typeof req.query?.path === 'string' && req.query.path.trim()
        ? req.query.path.trim()
        : typeof req.query?.slug === 'string' && req.query.slug.trim()
        ? `/${req.query.slug.trim().replace(/^\/+/, '')}`
        : '/';
    const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const guestName = typeof req.query?.to === 'string' ? req.query.to : '';

    const seo = await resolveDynamicSeoMetadata(normalizedPath, guestName);
    if (seo.isPrivate) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nocache');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    } else {
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(renderCrawlerOgHtml(seo));
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      runtime: IS_VERCEL ? 'vercel' : 'node',
    });
  });

  // Check admin auth setup state
  app.get('/api/admin/status', (req, res) => {
    const envPass = getEnvAdminPassword();
    const envEmail = getEnvAdminEmail();
    const stored = readStoredCredential();
    const configuredViaEnv = envPass.length > 0;
    const needsSetup = !configuredViaEnv && stored === null;
    const requiresEmail = configuredViaEnv ? envEmail.length > 0 : Boolean(stored?.email);

    const session = verifyBearerToken(req.headers.authorization);
    res.json({
      needsSetup,
      configuredViaEnv,
      requiresEmail,
      authenticated: session !== null,
      email: session?.email ?? '',
      onVercel: IS_VERCEL,
    });
  });

  // Verify active session bearer token
  app.get('/api/admin/session', (req, res) => {
    const session = verifyBearerToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir.' });
      return;
    }
    res.json({
      authenticated: true,
      email: session.email,
      expiresAt: session.exp,
    });
  });

  // One-time first-run admin setup/claim route
  app.post('/api/admin/setup', (req, res) => {
    const rl = checkRateLimit(req);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Terlalu banyak percobaan. Silakan coba lagi dalam ${Math.ceil(rl.retryAfterSec / 60)} menit.`,
      });
      return;
    }

    if (getEnvAdminPassword().length > 0 || readStoredCredential() !== null) {
      res.status(409).json({ error: 'Akun admin sudah terdaftar dan terkunci.' });
      return;
    }

    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (rawEmail && !isValidEmail(rawEmail)) {
      res.status(400).json({ error: 'Format email admin tidak valid.' });
      return;
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password admin harus terdiri dari 8 sampai 128 karakter.' });
      return;
    }

    const { salt, hash } = hashPassword(rawPassword);
    const nowIso = new Date().toISOString();
    const credential = {
      email: rawEmail,
      salt,
      hash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      writeCredentialAtomic(credential, false);
    } catch (err) {
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code === 'EEXIST') {
        res.status(409).json({ error: 'Akun admin sudah diklaim oleh pemilik.' });
        return;
      }
      res.status(500).json({ error: 'Gagal menyimpan konfigurasi admin di server.' });
      return;
    }

    clearRateLimit(req);
    const { token, exp } = createSignedToken(rawEmail || 'admin');
    res.status(201).json({
      token,
      email: rawEmail || 'admin',
      expiresAt: exp,
      configuredViaEnv: false,
    });
  });

  // Admin login endpoint
  app.post('/api/admin/login', (req, res) => {
    const rl = checkRateLimit(req);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${Math.ceil(rl.retryAfterSec / 60)} menit.`,
      });
      return;
    }

    const envPass = getEnvAdminPassword();
    const envEmail = getEnvAdminEmail();
    const stored = readStoredCredential();

    if (envPass.length === 0 && stored === null) {
      res.status(403).json({
        error: 'Akun admin belum diatur. Silakan buat password admin terlebih dahulu.',
        needsSetup: true,
      });
      return;
    }

    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawPassword || rawPassword.length > 128) {
      recordFailedAttempt(req);
      res.status(401).json({ error: 'Email atau password admin tidak sesuai.' });
      return;
    }

    let emailMatches = true;
    let passwordMatches = false;
    let resolvedEmail = 'admin';

    if (envPass.length > 0) {
      if (envEmail.length > 0) {
        emailMatches = rawEmail.length > 0 && verifyStringsTimingSafe(rawEmail, envEmail);
        resolvedEmail = envEmail;
      } else {
        resolvedEmail = rawEmail || 'admin';
      }
      passwordMatches = verifyStringsTimingSafe(rawPassword, envPass);
    } else if (stored !== null) {
      if (stored.email.length > 0) {
        emailMatches = rawEmail.length > 0 && verifyStringsTimingSafe(rawEmail, stored.email);
        resolvedEmail = stored.email;
      } else {
        resolvedEmail = rawEmail || 'admin';
      }
      passwordMatches = verifyPasswordAgainstHash(rawPassword, stored.salt, stored.hash);
    }

    if (!emailMatches || !passwordMatches) {
      recordFailedAttempt(req);
      res.status(401).json({ error: 'Email atau password admin tidak sesuai.' });
      return;
    }

    clearRateLimit(req);
    const { token, exp } = createSignedToken(resolvedEmail);
    res.json({
      token,
      email: resolvedEmail,
      expiresAt: exp,
      configuredViaEnv: envPass.length > 0,
    });
  });

  // Logout invalidates the active server session immediately
  app.post('/api/admin/logout', (req, res) => {
    const session = verifyBearerToken(req.headers.authorization);
    if (session) {
      activeSessions.delete(session.jti);
      revokedSessions.add(session.jti);
    }
    res.json({ ok: true });
  });

  // Authenticated route to rotate claimed password
  app.post('/api/admin/change-password', (req, res) => {
    const session = verifyBearerToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ code: 'SESSION_EXPIRED', error: 'Sesi admin tidak valid. Silakan login kembali.' });
      return;
    }

    if (getEnvAdminPassword().length > 0) {
      res.status(403).json({
        error: 'Password saat ini dikunci lewat environment variable ADMIN_PASSWORD.',
      });
      return;
    }

    const stored = readStoredCredential();
    if (!stored) {
      res.status(404).json({ error: 'Data kredensial admin tidak ditemukan.' });
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const nextEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : stored.email;

    if (!verifyPasswordAgainstHash(currentPassword, stored.salt, stored.hash)) {
      res.status(401).json({ code: 'INVALID_CURRENT_PASSWORD', error: 'Password lama yang Anda masukkan salah.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password baru harus terdiri dari 8 sampai 128 karakter.' });
      return;
    }
    if (nextEmail && !isValidEmail(nextEmail)) {
      res.status(400).json({ error: 'Format email admin tidak valid.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    const updated = {
      email: nextEmail,
      salt,
      hash,
      createdAt: stored.createdAt,
      updatedAt: new Date().toISOString(),
    };

    try {
      writeCredentialAtomic(updated, true);
    } catch {
      res.status(500).json({ error: 'Gagal memperbarui password admin.' });
      return;
    }

    revokedSessions.add(session.jti);
    activeSessions.clear();
    const { token, exp } = createSignedToken(updated.email || 'admin');
    res.json({
      ok: true,
      token,
      email: updated.email || 'admin',
      expiresAt: exp,
    });
  });

  // Server-side Client Magic Link Verification (?token=...)
  app.post('/api/client/verify-token', async (req, res) => {
    const rl = checkRateLimit(req);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Terlalu banyak percobaan. Silakan coba lagi dalam ${Math.ceil(rl.retryAfterSec / 60)} menit.`,
      });
      return;
    }

    const supabaseAdmin = getServerSupabase();
    if (!supabaseAdmin) {
      res.status(503).json({
        unconfigured: true,
        error: 'Konfigurasi server Supabase belum aktif.',
      });
      return;
    }

    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const rawSlug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';

    if (!rawToken || rawToken.length < 4 || rawToken.length > 200) {
      recordFailedAttempt(req);
      res.status(400).json({ error: 'Token akses tidak valid.' });
      return;
    }

    let query = supabaseAdmin
      .from('events')
      .select('*')
      .eq('access_token', rawToken)
      .eq('token_enabled', true);

    if (rawSlug && rawSlug.length <= 120) {
      query = query.eq('slug', rawSlug);
    }

    const { data: eventRow, error } = await query.maybeSingle();
    if (error || !eventRow || !eventRow.access_token) {
      recordFailedAttempt(req);
      res.status(401).json({
        error: 'Tautan akses pribadi tidak ditemukan atau sudah dinonaktifkan admin.',
      });
      return;
    }

    if (!verifyStringsTimingSafe(String(eventRow.access_token), rawToken)) {
      recordFailedAttempt(req);
      res.status(401).json({ error: 'Tautan akses pribadi tidak valid.' });
      return;
    }

    clearRateLimit(req);

    const { data: guestRows } = await supabaseAdmin
      .from('guests')
      .select('*')
      .eq('event_id', eventRow.id)
      .order('created_at', { ascending: false });

    const { clientToken, expiresAt } = createClientSessionToken(
      eventRow.id,
      eventRow.slug,
      eventRow.access_token
    );

    res.json({
      clientToken,
      expiresAt,
      event: sanitizeEventForClient(eventRow),
      guests: Array.isArray(guestRows) ? guestRows : [],
    });
  });

  // Scoped Client Workspace Read (authenticated via Magic Link Bearer session)
  app.get('/api/client/event', async (req, res) => {
    const ctx = await resolveAuthorizedClientEvent(req, res);
    if (!ctx) return;

    const { data: guestRows } = await ctx.supabaseAdmin
      .from('guests')
      .select('*')
      .eq('event_id', ctx.eventRow.id)
      .order('created_at', { ascending: false });

    res.json({
      event: sanitizeEventForClient(ctx.eventRow),
      guests: Array.isArray(guestRows) ? guestRows : [],
    });
  });

  // Save Cloudinary gallery_urls array to events table
  app.patch('/api/client/event/gallery', async (req, res) => {
    const ctx = await resolveAuthorizedClientEvent(req, res);
    if (!ctx) return;

    const rawUrls = req.body?.gallery_urls;
    if (!Array.isArray(rawUrls) || rawUrls.length > 40) {
      res.status(400).json({ error: 'Daftar URL galeri tidak valid.' });
      return;
    }

    const cleanUrls = rawUrls
      .map((u) => (typeof u === 'string' ? u.trim() : ''))
      .filter((u) => u.length > 0);

    if (cleanUrls.some((u) => !isValidRemoteHttpUrl(u))) {
      res.status(400).json({
        error: 'Semua foto galeri harus berupa tautan gambar HTTPS/HTTP yang valid (Cloudinary).',
      });
      return;
    }

    const { error } = await ctx.supabaseAdmin
      .from('events')
      .update({ gallery_urls: cleanUrls, updated_at: new Date().toISOString() })
      .eq('id', ctx.eventRow.id);

    if (error) {
      res.status(500).json({ error: 'Gagal menyimpan daftar foto galeri ke database.' });
      return;
    }

    res.json({ ok: true, gallery_urls: cleanUrls });
  });

  // Scoped Guest Create
  app.post('/api/client/guests', async (req, res) => {
    const ctx = await resolveAuthorizedClientEvent(req, res);
    if (!ctx) return;

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 30) : '';
    const rawGroup = typeof req.body?.group === 'string' ? req.body.group.trim() : 'Teman';
    const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : 'Belum Konfirmasi';
    const guestCount = Math.max(0, Math.min(20, Number(req.body?.guestCount) || 1));

    if (!name || name.length > 120) {
      res.status(400).json({ error: 'Nama tamu wajib diisi (maks 120 karakter).' });
      return;
    }

    const allowedGroups = new Set(['Keluarga', 'Teman', 'Rekan Kerja', 'VIP', 'Lainnya']);
    const allowedStatuses = new Set(['Hadir', 'Tidak Hadir', 'Belum Konfirmasi', 'Masih Ragu']);
    const guestGroup = allowedGroups.has(rawGroup) ? rawGroup : 'Teman';
    const status = allowedStatuses.has(rawStatus) ? rawStatus : 'Belum Konfirmasi';

    let insertResult = await ctx.supabaseAdmin
      .from('guests')
      .insert([
        {
          event_id: ctx.eventRow.id,
          name,
          ...(phone ? { phone } : {}),
          guest_group: guestGroup,
          status,
          guest_count: status === 'Tidak Hadir' ? 0 : guestCount,
          checked_in: false,
        },
      ])
      .select('*')
      .single();

    if (insertResult.error) {
      insertResult = await ctx.supabaseAdmin
        .from('guests')
        .insert([
          {
            event_id: ctx.eventRow.id,
            guest_name: name,
            status,
            guest_count: status === 'Tidak Hadir' ? 0 : guestCount,
          },
        ])
        .select('*')
        .single();
    }

    if (insertResult.error || !insertResult.data) {
      res.status(500).json({ error: 'Gagal menambahkan tamu baru.' });
      return;
    }

    res.status(201).json({ guest: insertResult.data });
  });

  // Scoped Guest Update (RSVP Status / Venue QR Check-in)
  app.patch('/api/client/guests/:guestId', async (req, res) => {
    const ctx = await resolveAuthorizedClientEvent(req, res);
    if (!ctx) return;

    const guestId = String(req.params.guestId || '').trim();
    if (!guestId || guestId.length > 80) {
      res.status(400).json({ error: 'ID tamu tidak valid.' });
      return;
    }

    const updatePayload = { updated_at: new Date().toISOString() };
    const allowedStatuses = new Set(['Hadir', 'Tidak Hadir', 'Belum Konfirmasi', 'Masih Ragu']);

    if (typeof req.body?.status === 'string') {
      if (!allowedStatuses.has(req.body.status)) {
        res.status(400).json({ error: 'Status kehadiran tidak valid.' });
        return;
      }
      updatePayload.status = req.body.status;
    }
    if (req.body?.guestCount !== undefined) {
      updatePayload.guest_count = Math.max(0, Math.min(20, Number(req.body.guestCount) || 0));
    }
    if (typeof req.body?.checkedIn === 'boolean') {
      updatePayload.checked_in = req.body.checkedIn;
    }
    if (typeof req.body?.checkedInAt === 'string' || req.body?.checkedInAt === null) {
      updatePayload.checked_in_at = req.body.checkedInAt;
    }

    const { error } = await ctx.supabaseAdmin
      .from('guests')
      .update(updatePayload)
      .eq('id', guestId)
      .eq('event_id', ctx.eventRow.id);

    if (error) {
      res.status(500).json({ error: 'Gagal memperbarui status tamu.' });
      return;
    }

    res.json({ ok: true });
  });

  // Scoped Guest Delete
  app.delete('/api/client/guests/:guestId', async (req, res) => {
    const ctx = await resolveAuthorizedClientEvent(req, res);
    if (!ctx) return;

    const guestId = String(req.params.guestId || '').trim();
    if (!guestId || guestId.length > 80) {
      res.status(400).json({ error: 'ID tamu tidak valid.' });
      return;
    }

    const { error } = await ctx.supabaseAdmin
      .from('guests')
      .delete()
      .eq('id', guestId)
      .eq('event_id', ctx.eventRow.id);

    if (error) {
      res.status(500).json({ error: 'Gagal menghapus data tamu.' });
      return;
    }

    res.json({ ok: true });
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  return app;
}

const app = createApiApp();

export default app;
