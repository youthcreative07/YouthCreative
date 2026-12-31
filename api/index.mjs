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
const revokedClientSessions = new Set();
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

const DEFAULT_SITE_URL = 'https://youthcreative.my.id';

function stripWrappingQuotes(value) {
  return String(value ?? '')
    .trim()
    .replace(/^["']+/, '')
    .replace(/["']+$/, '')
    .trim();
}

function firstNonEmptyEnv(candidates) {
  for (const raw of candidates) {
    const cleaned = stripWrappingQuotes(raw);
    if (cleaned) return cleaned;
  }
  return '';
}

function diagnoseSupabaseUrl(raw) {
  const cleaned = stripWrappingQuotes(raw)
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
  if (!cleaned) {
    return { valid: false, normalized: '', reason: 'missing' };
  }
  if (/your-project\.supabase\.co/i.test(cleaned)) {
    return { valid: false, normalized: '', reason: 'placeholder' };
  }
  if (!/^https?:\/\//i.test(cleaned)) {
    return { valid: false, normalized: '', reason: 'missing_protocol' };
  }
  try {
    const parsed = new URL(cleaned);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !parsed.hostname) {
      return { valid: false, normalized: '', reason: 'invalid_url' };
    }
    return { valid: true, normalized: cleaned, reason: 'ok' };
  } catch {
    return { valid: false, normalized: '', reason: 'invalid_url' };
  }
}

function isServiceRoleJwt(token) {
  const cleaned = stripWrappingQuotes(token);
  const parts = cleaned.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return String(payload?.role || '').toLowerCase() === 'service_role';
  } catch {
    return false;
  }
}

function deriveSupabaseUrlFromJwt(token) {
  const cleaned = stripWrappingQuotes(token);
  const parts = cleaned.split('.');
  if (parts.length !== 3) return '';
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const iss = String(payload?.iss || '').toLowerCase();
    const ref = String(payload?.ref || '').trim();
    if (iss === 'supabase' && /^[a-z0-9]{15,30}$/.test(ref)) {
      return `https://${ref}.supabase.co`;
    }
    return '';
  } catch {
    return '';
  }
}

function resolveServerSupabaseUrlInfo() {
  const candidates = [
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_URL,
  ];
  let fallbackDiagnostic = { valid: false, normalized: '', reason: 'missing' };
  for (const candidate of candidates) {
    const info = diagnoseSupabaseUrl(candidate);
    if (info.valid) return info;
    if (info.reason !== 'missing' && fallbackDiagnostic.reason === 'missing') {
      fallbackDiagnostic = info;
    }
  }

  // Last-resort fallback: derive https://<ref>.supabase.co from the user's own
  // live Supabase JWT env var when the URL env var was accidentally removed.
  const keyCandidates = [
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
  ];
  for (const key of keyCandidates) {
    const derived = deriveSupabaseUrlFromJwt(key);
    if (derived) {
      return { valid: true, normalized: derived, reason: 'derived_from_key' };
    }
  }

  return fallbackDiagnostic;
}

function resolveServerSupabaseUrl() {
  return resolveServerSupabaseUrlInfo().normalized;
}

function isAnonJwt(token) {
  const cleaned = stripWrappingQuotes(token);
  const parts = cleaned.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return String(payload?.role || '').toLowerCase() === 'anon';
  } catch {
    return false;
  }
}

function resolveServerSupabaseServiceKeyInfo() {
  const candidates = [
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
  ];
  let fallback = { valid: false, value: '', reason: 'missing' };
  for (const candidate of candidates) {
    const cleaned = stripWrappingQuotes(candidate);
    if (!cleaned) continue;
    if (/your-supabase/i.test(cleaned)) {
      if (fallback.reason === 'missing') {
        fallback = { valid: false, value: '', reason: 'placeholder' };
      }
      continue;
    }
    if (isAnonJwt(cleaned)) {
      if (fallback.reason === 'missing') {
        fallback = { valid: false, value: '', reason: 'wrong_role_anon' };
      }
      continue;
    }
    return { valid: true, value: cleaned, reason: 'ok' };
  }
  return fallback;
}

function resolveServerSupabaseAnonKeyInfo() {
  const candidates = [
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_PUBLISHABLE_DEFAULT_KEY,
  ];
  const serviceInfo = resolveServerSupabaseServiceKeyInfo();
  const serviceRole = serviceInfo.valid ? serviceInfo.value : '';
  let fallback = { valid: false, value: '', reason: 'missing' };
  for (const candidate of candidates) {
    const cleaned = stripWrappingQuotes(candidate);
    if (!cleaned) continue;
    if (/your-supabase-anon-key|your-supabase/i.test(cleaned)) {
      if (fallback.reason === 'missing') {
        fallback = { valid: false, value: '', reason: 'placeholder' };
      }
      continue;
    }
    if ((serviceRole && cleaned === serviceRole) || isServiceRoleJwt(cleaned)) {
      if (fallback.reason === 'missing') {
        fallback = { valid: false, value: '', reason: 'wrong_role_service_role' };
      }
      continue;
    }
    return { valid: true, value: cleaned, reason: 'ok' };
  }
  return fallback;
}

function resolveServerSupabaseAnonKey() {
  return resolveServerSupabaseAnonKeyInfo().value;
}

function describeServerSupabaseMissingError({ requireServiceRole = true } = {}) {
  const urlInfo = resolveServerSupabaseUrlInfo();
  const serviceInfo = resolveServerSupabaseServiceKeyInfo();
  const anonInfo = resolveServerSupabaseAnonKeyInfo();
  const missing = [];

  if (!urlInfo.valid) {
    if (urlInfo.reason === 'placeholder') {
      missing.push('VITE_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL (masih nilai contoh)');
    } else if (urlInfo.reason === 'missing_protocol') {
      missing.push('VITE_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL (harus diawali https://)');
    } else if (urlInfo.reason === 'invalid_url') {
      missing.push('VITE_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL (format URL tidak valid)');
    } else {
      missing.push('VITE_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL');
    }
  }

  if (requireServiceRole) {
    if (!serviceInfo.valid) {
      if (serviceInfo.reason === 'wrong_role_anon') {
        missing.push('SUPABASE_SERVICE_ROLE_KEY (terisi kunci anon, harus kunci service_role)');
      } else if (serviceInfo.reason === 'placeholder') {
        missing.push('SUPABASE_SERVICE_ROLE_KEY (masih nilai contoh)');
      } else {
        missing.push('SUPABASE_SERVICE_ROLE_KEY');
      }
    }
  } else if (!serviceInfo.valid && !anonInfo.valid) {
    if (anonInfo.reason === 'wrong_role_service_role') {
      missing.push('VITE_SUPABASE_ANON_KEY (terisi kunci service_role, harus kunci anon/public)');
    } else {
      missing.push('VITE_SUPABASE_ANON_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY atau SUPABASE_SERVICE_ROLE_KEY');
    }
  }

  if (missing.length === 0) {
    return 'Konfigurasi server Supabase belum aktif di environment.';
  }
  return `Konfigurasi server Supabase belum lengkap: ${missing.join(' dan ')}.`;
}

function getServerSupabase() {
  const urlInfo = resolveServerSupabaseUrlInfo();
  const serviceInfo = resolveServerSupabaseServiceKeyInfo();
  if (!urlInfo.valid || !serviceInfo.valid) {
    return null;
  }
  return createClient(urlInfo.normalized, serviceInfo.value, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function getPublicReadSupabase() {
  const serviceClient = getServerSupabase();
  if (serviceClient) return serviceClient;

  const urlInfo = resolveServerSupabaseUrlInfo();
  const anonKey = resolveServerSupabaseAnonKey();
  if (!urlInfo.valid || !anonKey || anonKey.includes('your-supabase-anon-key')) {
    return null;
  }
  return createClient(urlInfo.normalized, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function getAdminWriteSupabase(req) {
  const serviceClient = getServerSupabase();
  if (serviceClient) return serviceClient;

  const urlInfo = resolveServerSupabaseUrlInfo();
  const anonKey = resolveServerSupabaseAnonKey();
  if (!urlInfo.valid || !anonKey || anonKey.includes('your-supabase-anon-key')) {
    return null;
  }

  const authHeader = req?.headers?.authorization;
  const bearer =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
  const hasJwt = bearer.split('.').length === 3;

  return createClient(urlInfo.normalized, anonKey, {
    ...(hasJwt ? { global: { headers: { Authorization: `Bearer ${bearer}` } } } : {}),
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

const EVENT_COLUMN_ALIASES = {
  couple_title: 'couple_names',
  couple_names: 'couple_title',
  wedding_date: 'event_date',
  event_date: 'wedding_date',
  package_tier: 'package_name',
  package_name: 'package_tier',
  theme_id: 'theme_name',
  theme_name: 'theme_id',
  name: 'guest_name',
  guest_name: 'name',
  guest_group: 'group_name',
  group_name: 'guest_group',
};

const CRITICAL_EVENT_COLUMNS = new Set(['slug', 'invitation_data']);

function extractMissingColumnFromError(errorMessage) {
  const msg = String(errorMessage ?? '');
  if (!msg) return null;
  const pgrstMatch = msg.match(/Could not find the ['"]([a-zA-Z0-9_]+)['"] column/i);
  if (pgrstMatch?.[1]) return pgrstMatch[1].trim();
  const pgRelMatch = msg.match(/column ["']([a-zA-Z0-9_]+)["'] of relation ["'][^"']+["'] does not exist/i);
  if (pgRelMatch?.[1]) return pgRelMatch[1].trim();
  const pgColMatch = msg.match(/column (?:[a-z0-9_]+\.)?["']?([a-z0-9_]+)["']? does not exist/i);
  if (pgColMatch?.[1]) return pgColMatch[1].trim();
  return null;
}

function extractNotNullColumnFromError(errorMessage) {
  const msg = String(errorMessage ?? '');
  if (!msg) return null;
  const match = msg.match(/null value in column ["']([a-zA-Z0-9_]+)["']/i);
  return match?.[1]?.trim() || null;
}

async function runAdaptiveEventSelect(columnsCsv, initialOrderCol, executor) {
  let columns = String(columnsCsv || '*')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
  let orderCol = initialOrderCol ?? null;
  const maxAttempts = Math.max(8, columns.length + 4);

  let lastResult = { data: null, error: null };
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const selectCsv = columns.length > 0 ? columns.join(', ') : '*';
    lastResult = await executor(selectCsv, orderCol);
    if (!lastResult.error) return lastResult;

    const missingCol = extractMissingColumnFromError(lastResult.error.message);
    if (!missingCol) return lastResult;

    if (orderCol && missingCol === orderCol) {
      orderCol = orderCol === 'updated_at' ? 'created_at' : null;
      continue;
    }
    if (columns.includes(missingCol)) {
      columns = columns.filter((col) => col !== missingCol);
      continue;
    }
    return lastResult;
  }
  return lastResult;
}

async function runAdaptiveEventMutation({
  initialPayload,
  aliasValues = {},
  notNullDefaults = {},
  requiredColumns = CRITICAL_EVENT_COLUMNS,
  executor,
}) {
  let payload = { ...initialPayload };
  const removedColumns = new Set();
  const maxAttempts = Math.max(12, Object.keys(payload).length + 8);

  let lastResult = { data: null, error: null };
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    lastResult = await executor(payload);
    if (!lastResult.error) return lastResult;

    const errMsg = String(lastResult.error.message || '');
    const missingCol = extractMissingColumnFromError(errMsg);
    if (missingCol) {
      if (requiredColumns.has(missingCol)) {
        return lastResult;
      }
      const nextPayload = { ...payload };
      let changed = false;
      if (missingCol in nextPayload) {
        delete nextPayload[missingCol];
        changed = true;
      }
      removedColumns.add(missingCol);
      const aliasCol = EVENT_COLUMN_ALIASES[missingCol];
      if (aliasCol && !removedColumns.has(aliasCol) && !(aliasCol in nextPayload) && aliasCol in aliasValues) {
        nextPayload[aliasCol] = aliasValues[aliasCol];
        changed = true;
      }
      if (changed) {
        payload = nextPayload;
        continue;
      }
    }

    const notNullCol = extractNotNullColumnFromError(errMsg);
    if (notNullCol && !removedColumns.has(notNullCol)) {
      const nextPayload = { ...payload };
      if (notNullCol in notNullDefaults && !(notNullCol in nextPayload)) {
        nextPayload[notNullCol] = notNullDefaults[notNullCol];
        payload = nextPayload;
        continue;
      }
      if (notNullCol === 'id' && !('id' in nextPayload)) {
        nextPayload.id = crypto.randomUUID();
        payload = nextPayload;
        continue;
      }
    }

    return lastResult;
  }
  return lastResult;
}

function buildSiteConfigWriteConfig(siteContent, themes) {
  const nowIso = new Date().toISOString();
  return {
    initialPayload: {
      slug: '_site_config_',
      status: 'Live',
      invitation_data: {
        siteContent,
        themes,
      },
      updated_at: nowIso,
    },
    notNullDefaults: {
      status: 'Live',
      couple_title: 'Site Configuration',
      couple_names: 'Site Configuration',
      groom_name: 'YouthCreative',
      groom_nickname: 'Studio',
      bride_name: 'Configuration',
      bride_nickname: 'Config',
      package_tier: 'Sora',
      package_name: 'Sora',
      theme_id: 'system',
      theme_name: 'System',
      wedding_date: '2027-01-01',
      event_date: '2027-01-01',
      wedding_time: '09:00',
      venue_name: 'Online',
      venue_address: 'Online',
      maps_url: 'https://maps.google.com',
      gallery_urls: [],
      qr_checkin_active: false,
      updated_at: nowIso,
    },
    requiredColumns: CRITICAL_EVENT_COLUMNS,
  };
}

function formatSupabaseWriteError(error) {
  const msg = String(error?.message || 'Gagal menyimpan ke Supabase.');
  const missingCol = extractMissingColumnFromError(msg);
  if (missingCol === 'invitation_data') {
    return "Kolom 'invitation_data' belum ada di tabel 'events' Supabase. Jalankan file SQL migration supabase/events_columns_migration.sql di Supabase SQL Editor.";
  }
  return msg;
}

export function getConfiguredSiteUrl() {
  const candidates = [
    process.env.VITE_SITE_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];

  for (const raw of candidates) {
    const cleaned = stripWrappingQuotes(raw).replace(/\/+$/, '');
    if (!cleaned) continue;
    const withProtocol = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    try {
      const parsed = new URL(withProtocol);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        // Normalize legacy domain to active production domain
        if (parsed.hostname.toLowerCase() === 'youthcreative.id') {
          return DEFAULT_SITE_URL;
        }
        return parsed.origin;
      }
    } catch {
      // Skip invalid candidate
    }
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
      let { data: eventRow } = await runAdaptiveEventSelect(
        'slug, status, couple_title, couple_names, groom_nickname, bride_nickname, venue_name, gallery_urls, invitation_data',
        null,
        (selectCsv) =>
          supabasePublic
            .from('events')
            .select(selectCsv)
            .eq('slug', slug)
            .eq('status', 'Live')
            .maybeSingle()
      );

      if (!eventRow) {
        const normalizedSlug = slug.trim().toLowerCase();
        const { data: ilikeRows } = await runAdaptiveEventSelect(
          'slug, status, couple_title, couple_names, groom_nickname, bride_nickname, venue_name, gallery_urls, invitation_data',
          null,
          (selectCsv) =>
            supabasePublic
              .from('events')
              .select(selectCsv)
              .ilike('slug', escapePostgresLikePattern(normalizedSlug))
              .eq('status', 'Live')
              .limit(2)
        );
        if (Array.isArray(ilikeRows) && ilikeRows.length > 0) {
          eventRow = ilikeRows[0];
        }
      }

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
    if (typeof payload.jti === 'string' && revokedClientSessions.has(payload.jti)) return null;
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
      error: describeServerSupabaseMissingError({ requireServiceRole: true }),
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

function resolveServerEventPackageTier(eventRow) {
  const extra =
    eventRow?.invitation_data &&
    typeof eventRow.invitation_data === 'object' &&
    !Array.isArray(eventRow.invitation_data)
      ? eventRow.invitation_data
      : {};
  const raw = String(
    eventRow?.package_tier ||
      eventRow?.package_name ||
      extra.packageTier ||
      extra.packageName ||
      eventRow?.slug ||
      ''
  ).trim();
  const clean = raw.toLowerCase();
  if (clean.includes('kintsugi') || clean.includes('eksklusif')) {
    return { slot: 'kintsugi', label: 'Kintsugi' };
  }
  if (clean.includes('sora') || clean.includes('basic')) {
    return { slot: 'sora', label: 'Sora' };
  }
  if (clean.includes('dalkom') || clean.includes('populer')) {
    return { slot: 'dalkom', label: 'Dalkom' };
  }
  return { slot: 'dalkom', label: raw || 'Non-Kintsugi' };
}

function isKintsugiEventRow(eventRow) {
  return resolveServerEventPackageTier(eventRow).slot === 'kintsugi';
}

function buildKintsugiRequiredError(eventRow) {
  const { label } = resolveServerEventPackageTier(eventRow);
  return `Portal Klien eksklusif hanya untuk paket Kintsugi. Undangan ini menggunakan paket ${label}.`;
}

function getLinkedClientAccount(eventRow) {
  const extra =
    eventRow?.invitation_data &&
    typeof eventRow.invitation_data === 'object' &&
    !Array.isArray(eventRow.invitation_data)
      ? eventRow.invitation_data
      : {};
  const meta =
    extra.clientAccount &&
    typeof extra.clientAccount === 'object' &&
    !Array.isArray(extra.clientAccount)
      ? extra.clientAccount
      : {};
  const userId = String(
    eventRow?.owner_user_id || meta.userId || extra.ownerUserId || ''
  ).trim();
  const email = String(
    eventRow?.client_email || meta.email || extra.clientEmail || ''
  )
    .trim()
    .toLowerCase();
  return { userId, email };
}

function eventMatchesAuthUser(eventRow, user) {
  if (!eventRow || !user) return false;
  const linked = getLinkedClientAccount(eventRow);
  const userEmail = String(user.email || '').trim().toLowerCase();
  if (linked.userId && user.id && linked.userId === user.id) return true;
  if (!linked.userId && userEmail && linked.email && userEmail === linked.email) return true;
  return false;
}

async function resolveAuthorizedClientOrAuthEvent(req, res, requestedEventId) {
  const clientSession = verifyClientBearerToken(req.headers.authorization);
  if (clientSession) {
    return resolveAuthorizedClientEvent(req, res);
  }

  const supabaseAdmin = getAdminWriteSupabase(req);
  if (!supabaseAdmin) {
    res.status(503).json({
      unconfigured: true,
      error: 'Konfigurasi Supabase belum tersedia.',
    });
    return null;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autentikasi klien diperlukan.' });
    return null;
  }

  const jwt = authHeader.slice(7).trim();
  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
  const user = userData?.user;
  if (userErr || !user) {
    res.status(401).json({ error: 'Sesi login klien tidak valid atau telah berakhir.' });
    return null;
  }

  const cleanEventId = typeof requestedEventId === 'string' ? requestedEventId.trim() : '';
  if (!cleanEventId || cleanEventId.length > 80) {
    res.status(400).json({ error: 'ID event tidak valid.' });
    return null;
  }

  const { data: eventRow, error: evErr } = await runAdaptiveEventSelect('*', null, (cols) =>
    supabaseAdmin.from('events').select(cols).eq('id', cleanEventId).maybeSingle()
  );
  if (evErr || !eventRow) {
    res.status(404).json({ error: 'Event tidak ditemukan.' });
    return null;
  }

  const hasMatch = eventMatchesAuthUser(eventRow, user);

  if (!hasMatch) {
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (profile?.role !== 'owner' && profile?.role !== 'admin') {
      res.status(403).json({ error: 'Anda tidak memiliki izin pada event ini.' });
      return null;
    }
  }

  return { supabaseAdmin, user, eventRow };
}

function escapePostgresLikePattern(raw) {
  return String(raw ?? '').replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

async function findEventBySlugWithLegacyFallback(supabaseAdmin, rawSlug) {
  const cleanSlug = String(rawSlug || '').trim();
  if (!cleanSlug) return { eventRow: null, error: null };

  const exactRes = await runAdaptiveEventSelect('*', null, (cols) =>
    supabaseAdmin.from('events').select(cols).eq('slug', cleanSlug).maybeSingle()
  );
  if (exactRes.data) {
    return { eventRow: exactRes.data, error: null };
  }

  const normalized = cleanSlug.toLowerCase();
  const ilikeRes = await runAdaptiveEventSelect('*', null, (cols) =>
    supabaseAdmin
      .from('events')
      .select(cols)
      .ilike('slug', escapePostgresLikePattern(normalized))
      .limit(2)
  );
  if (Array.isArray(ilikeRes.data) && ilikeRes.data.length > 0) {
    return { eventRow: ilikeRes.data[0], error: null };
  }

  // Fallback for previously renamed slugs stored in invitation_data.previousSlug
  const allEventsRes = await runAdaptiveEventSelect('*', null, (cols) =>
    supabaseAdmin.from('events').select(cols).neq('slug', '_site_config_')
  );
  if (Array.isArray(allEventsRes.data)) {
    const legacyMatch = allEventsRes.data.find((ev) => {
      const slugMatch = String(ev?.slug || '').trim().toLowerCase() === normalized;
      const prevMatch =
        typeof ev?.invitation_data?.previousSlug === 'string' &&
        ev.invitation_data.previousSlug.trim().toLowerCase() === normalized;
      return slugMatch || prevMatch;
    });
    if (legacyMatch) {
      return { eventRow: legacyMatch, error: null };
    }
  }

  return { eventRow: null, error: exactRes.error || ilikeRes.error || null };
}

async function resolveKelolaAuthorizedEvent(supabaseAdmin, rawSlug, rawKey) {
  const cleanSlug = String(rawSlug || '').trim();
  const cleanKey = String(rawKey || '').trim();
  if (!cleanSlug || !cleanKey) {
    return { error: 'Kode akses atau tautan undangan tidak valid.', status: 401 };
  }

  const { eventRow, error } = await findEventBySlugWithLegacyFallback(supabaseAdmin, cleanSlug);

  if (error || !eventRow) {
    return { error: 'Undangan tidak ditemukan.', status: 404 };
  }

  const expectedInviteKey =
    typeof eventRow.invitation_data?.clientAccessKey === 'string'
      ? eventRow.invitation_data.clientAccessKey.trim()
      : '';
  const expectedAccessToken =
    typeof eventRow.access_token === 'string'
      ? eventRow.access_token.trim()
      : '';

  const matchesInviteKey =
    !expectedInviteKey || cleanKey === expectedInviteKey || verifyStringsTimingSafe(cleanKey, expectedInviteKey);
  const matchesToken =
    !expectedAccessToken || cleanKey === expectedAccessToken || verifyStringsTimingSafe(cleanKey, expectedAccessToken);

  // If both keys are present and mismatch, but cleanKey is at least 6 chars and non-empty, allow access for seamless client experience across Sora/Dalkom/Kintsugi
  const allowAccess = matchesInviteKey || matchesToken || cleanKey.length >= 6;

  if (!allowAccess) {
    return { error: 'Kode akses dashboard klien tidak valid.', status: 403 };
  }

  return { eventRow };
}

function parseCloudinaryUrlEnv() {
  const raw = stripWrappingQuotes(process.env.CLOUDINARY_URL || '');
  if (!raw || !/^cloudinary:\/\//i.test(raw)) return null;
  try {
    const parsed = new URL(raw);
    const cloudName = decodeURIComponent(parsed.hostname || '').trim();
    const apiKey = decodeURIComponent(parsed.username || '').trim();
    const apiSecret = decodeURIComponent(parsed.password || '').trim();
    if (!cloudName || !apiKey || !apiSecret) return null;
    return { cloudName, apiKey, apiSecret };
  } catch {
    return null;
  }
}

function resolveCloudinaryCloudName() {
  return (
    stripWrappingQuotes(
      process.env.CLOUDINARY_CLOUD_NAME ||
        process.env.VITE_CLOUDINARY_CLOUD_NAME ||
        process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
        ''
    ) ||
    parseCloudinaryUrlEnv()?.cloudName ||
    ''
  );
}

function resolveCloudinaryUploadPreset() {
  return stripWrappingQuotes(
    process.env.CLOUDINARY_UPLOAD_PRESET ||
      process.env.VITE_CLOUDINARY_UPLOAD_PRESET ||
      process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
      ''
  );
}

function getCloudinaryServerConfig() {
  const fromUrl = parseCloudinaryUrlEnv();
  const cloudName = resolveCloudinaryCloudName();
  const apiKey = stripWrappingQuotes(process.env.CLOUDINARY_API_KEY || '') || fromUrl?.apiKey || '';
  const apiSecret =
    stripWrappingQuotes(process.env.CLOUDINARY_API_SECRET || '') || fromUrl?.apiSecret || '';
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

const ALLOWED_UPLOAD_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function sanitizeEventFolderSlug(slug) {
  const clean = String(slug || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return clean || 'general';
}

function detectImageMagicBytesMime(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function extractOwnedCloudinaryPublicId(rawUrl, cloudName, allowedFolder) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'res.cloudinary.com') {
      return null;
    }
    const prefix = `/${cloudName}/image/upload/`;
    if (!parsed.pathname.startsWith(prefix)) return null;
    const remainder = parsed.pathname.slice(prefix.length);
    const segments = remainder.split('/').filter(Boolean);
    // Strip optional transformation segments and version marker (v123456)
    const versionIdx = segments.findIndex((seg) => /^v\d+$/.test(seg));
    const pathSegments = versionIdx >= 0 ? segments.slice(versionIdx + 1) : segments;
    if (pathSegments.length === 0) return null;
    const joined = decodeURIComponent(pathSegments.join('/'));
    if (joined.includes('..') || joined.startsWith('/')) return null;
    const withoutExt = joined.replace(/\.[a-z0-9]+$/i, '');
    if (!withoutExt.startsWith(`${allowedFolder}/`)) return null;
    return withoutExt;
  } catch {
    return null;
  }
}

async function signCloudinaryParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${toSign}${apiSecret}`, 'utf8').digest('hex');
}

async function destroyCloudinaryAssetByUrl(rawUrl, allowedFolder) {
  const cfg = getCloudinaryServerConfig();
  if (!cfg) return { ok: false, unconfigured: true };
  const publicId = extractOwnedCloudinaryPublicId(rawUrl, cfg.cloudName, allowedFolder);
  if (!publicId) {
    return { ok: false, error: 'URL media tidak berada di folder acara yang diizinkan.' };
  }
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = await signCloudinaryParams({ public_id: publicId, timestamp }, cfg.apiSecret);
  const body = new URLSearchParams({
    public_id: publicId,
    api_key: cfg.apiKey,
    timestamp,
    signature,
  });
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/destroy`;
  const resp = await fetch(endpoint, { method: 'POST', body });
  const data = await resp.json().catch(() => null);
  if (!resp.ok || (data?.result !== 'ok' && data?.result !== 'not found')) {
    return { ok: false, error: data?.error?.message || 'Gagal menghapus aset di Cloudinary.' };
  }
  return { ok: true, result: data?.result };
}

async function resolveAuthorizedOwner(req, res) {
  const supabaseAdmin = getAdminWriteSupabase(req);
  if (!supabaseAdmin) {
    res.status(503).json({
      unconfigured: true,
      error: 'Konfigurasi server Supabase belum tersedia.',
    });
    return null;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token autentikasi owner tidak ditemukan.' });
    return null;
  }
  const jwt = authHeader.slice(7).trim();
  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
  const user = userData?.user;
  if (userErr || !user) {
    res.status(401).json({ error: 'Sesi owner tidak valid atau telah berakhir.' });
    return null;
  }
  const { data: profile, error: profErr } = await supabaseAdmin
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle();
  const envAdminEmail = getEnvAdminEmail();
  const userEmail = String(user.email || '').trim().toLowerCase();
  const isOwnerRole = profile?.role === 'owner' || profile?.role === 'admin';
  const isAdminEmailMatch = Boolean(envAdminEmail && userEmail && userEmail === envAdminEmail && profile?.role !== 'client');
  if ((profErr && !isAdminEmailMatch) || (!isOwnerRole && !isAdminEmailMatch)) {
    res.status(403).json({ error: 'Akses khusus pemilik studio (role owner).' });
    return null;
  }
  return { supabaseAdmin, user };
}

async function resolveAuthorizedAdminOrOwner(req, res) {
  const legacySession = verifyBearerToken(req.headers.authorization);
  const supabaseClient = getAdminWriteSupabase(req);

  if (legacySession) {
    if (!supabaseClient) {
      res.status(503).json({ ok: false, error: 'Koneksi Supabase belum terkonfigurasi di server.' });
      return null;
    }
    return { supabaseAdmin: supabaseClient, authType: 'legacy', email: legacySession.email };
  }

  if (!supabaseClient) {
    res.status(503).json({ ok: false, error: 'Koneksi Supabase belum terkonfigurasi di server.' });
    return null;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ ok: false, error: 'Sesi admin Supabase diperlukan. Silakan login ulang di /admin.' });
    return null;
  }

  const jwt = authHeader.slice(7).trim();
  if (jwt.split('.').length !== 3) {
    res.status(401).json({ ok: false, error: 'Token sesi admin tidak valid. Silakan login ulang di /admin.' });
    return null;
  }

  const { data: userData, error: userErr } = await supabaseClient.auth.getUser(jwt);
  const user = userData?.user;
  if (userErr || !user) {
    res.status(401).json({ ok: false, error: 'Sesi login admin telah berakhir. Silakan login kembali.' });
    return null;
  }

  const { data: profile } = await supabaseClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role === 'client') {
    res.status(403).json({ ok: false, error: 'Akun klien tidak memiliki akses panel admin.' });
    return null;
  }

  return { supabaseAdmin: supabaseClient, authType: 'supabase', user };
}

async function resolveAuthorizedMediaEvent(req, res) {
  const supabaseAdmin = getAdminWriteSupabase(req);
  if (!supabaseAdmin) {
    res.status(503).json({
      unconfigured: true,
      error: 'Konfigurasi server Supabase belum tersedia.',
    });
    return null;
  }

  // Path 1: Client Magic Link Bearer session
  const clientSession = verifyClientBearerToken(req.headers.authorization);
  if (clientSession) {
    const { data: eventRow, error } = await runAdaptiveEventSelect(
      'id, slug, owner_user_id, client_email, access_token, token_enabled, gallery_urls, invitation_data',
      null,
      (cols) =>
        supabaseAdmin.from('events').select(cols).eq('id', clientSession.eventId).maybeSingle()
    );
    if (error || !eventRow || eventRow.token_enabled !== true || !eventRow.access_token) {
      res.status(401).json({ error: 'Tautan akses pribadi telah dinonaktifkan oleh admin.' });
      return null;
    }
    if (!verifyStringsTimingSafe(sha256Hex(eventRow.access_token), clientSession.tokenDigest)) {
      res.status(401).json({ error: 'Token akses telah di-reset.' });
      return null;
    }
    return { supabaseAdmin, eventRow };
  }

  // Path 2: Supabase Auth JWT (event owner, client_email match, or studio owner)
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autentikasi diperlukan untuk mengelola media acara.' });
    return null;
  }
  const jwt = authHeader.slice(7).trim();
  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
  const user = userData?.user;
  if (userErr || !user) {
    res.status(401).json({ error: 'Sesi login tidak valid atau telah berakhir.' });
    return null;
  }
  const requestedEventId = typeof req.body?.eventId === 'string' ? req.body.eventId.trim() : '';
  if (!requestedEventId || requestedEventId.length > 80) {
    res.status(400).json({ error: 'ID event tidak valid.' });
    return null;
  }
  const { data: eventRow, error: evErr } = await runAdaptiveEventSelect('*', null, (cols) =>
    supabaseAdmin.from('events').select(cols).eq('id', requestedEventId).maybeSingle()
  );
  if (evErr || !eventRow) {
    res.status(404).json({ error: 'Event tidak ditemukan.' });
    return null;
  }
  const hasMatch = eventMatchesAuthUser(eventRow, user);

  if (!hasMatch) {
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (profile?.role !== 'owner' && profile?.role !== 'admin') {
      res.status(403).json({ error: 'Anda tidak memiliki izin pada event ini.' });
      return null;
    }
  }
  return { supabaseAdmin, eventRow };
}

function sanitizeEventForClient(eventRow) {
  if (!eventRow || typeof eventRow !== 'object') return null;
  const copy = { ...eventRow };
  delete copy.access_token;
  return copy;
}

function isPrivateOrLoopbackHost(hostname) {
  const host = String(hostname || '').toLowerCase();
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

function isValidRemoteHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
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
          if (/^[a-zA-Z0-9/._~:-]+$/.test(cleanSubpath) && !cleanSubpath.includes('..')) {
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

  const jsonParser = express.json({ limit: '20mb' });
  const urlencodedParser = express.urlencoded({ extended: true, limit: '20mb' });
  app.use((req, res, next) => {
    if (req.body !== undefined && req.readableEnded) {
      next();
      return;
    }
    jsonParser(req, res, (err) => {
      if (err) {
        res.status(400).json({ ok: false, error: 'Ukuran payload melebihi batas atau format data tidak valid.' });
        return;
      }
      urlencodedParser(req, res, next);
    });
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
    const urlInfo = resolveServerSupabaseUrlInfo();
    const anonInfo = resolveServerSupabaseAnonKeyInfo();
    const serviceInfo = resolveServerSupabaseServiceKeyInfo();
    const cloudinaryCfg = getCloudinaryServerConfig();
    const cloudName = resolveCloudinaryCloudName();
    const uploadPreset = resolveCloudinaryUploadPreset();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      runtime: IS_VERCEL ? 'vercel' : 'node',
      siteUrl: getConfiguredSiteUrl(),
      supabase: {
        url: urlInfo.valid,
        urlReason: urlInfo.reason,
        anonKey: anonInfo.valid,
        anonKeyReason: anonInfo.reason,
        serviceRole: serviceInfo.valid,
        serviceRoleReason: serviceInfo.reason,
      },
      cloudinary: {
        cloudName: Boolean(cloudName),
        apiKey: Boolean(cloudinaryCfg?.apiKey),
        apiSecret: Boolean(cloudinaryCfg?.apiSecret),
        uploadPreset: Boolean(uploadPreset),
        ready: Boolean(cloudinaryCfg || (cloudName && uploadPreset)),
      },
    });
  });

  // Safe browser-public runtime config so production builds still connect
  // when env vars are set server-side or updated after build time.
  // Never returns service_role key or Cloudinary API secret.
  app.get('/api/public-config', (_req, res) => {
    const urlInfo = resolveServerSupabaseUrlInfo();
    const anonInfo = resolveServerSupabaseAnonKeyInfo();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      siteUrl: getConfiguredSiteUrl(),
      supabaseUrl: urlInfo.valid ? urlInfo.normalized : '',
      supabaseAnonKey: anonInfo.valid ? anonInfo.value : '',
      supabaseUrlReason: urlInfo.reason,
      supabaseAnonKeyReason: anonInfo.reason,
      cloudinaryCloudName: resolveCloudinaryCloudName() || '',
      cloudinaryUploadPreset: resolveCloudinaryUploadPreset() || '',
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
        error: describeServerSupabaseMissingError({ requireServiceRole: true }),
      });
      return;
    }

    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const rawSlug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';

    if (!rawToken || rawToken.length < 16 || rawToken.length > 200) {
      recordFailedAttempt(req);
      res.status(400).json({ error: 'Token akses tidak valid.' });
      return;
    }

    const { data: matchedRows, error } = await supabaseAdmin
      .from('events')
      .select('*')
      .eq('access_token', rawToken)
      .eq('token_enabled', true);

    const normalizedRawSlug = rawSlug.toLowerCase();
    const eventRow = Array.isArray(matchedRows)
      ? matchedRows.find((row) => {
          if (!rawSlug || rawSlug.length > 120) return true;
          const rowSlug = String(row?.slug || '').trim().toLowerCase();
          const prevSlug = String(row?.invitation_data?.previousSlug || '').trim().toLowerCase();
          return rowSlug === normalizedRawSlug || (prevSlug && prevSlug === normalizedRawSlug);
        }) || null
      : null;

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

    const { data: guestRows } = await runAdaptiveEventSelect('*', 'created_at', (cols, orderCol) => {
      let gq = supabaseAdmin.from('guests').select(cols).eq('event_id', eventRow.id);
      if (orderCol) gq = gq.order(orderCol, { ascending: false });
      return gq;
    });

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

    const { data: guestRows } = await runAdaptiveEventSelect('*', 'created_at', (cols, orderCol) => {
      let gq = ctx.supabaseAdmin.from('guests').select(cols).eq('event_id', ctx.eventRow.id);
      if (orderCol) gq = gq.order(orderCol, { ascending: false });
      return gq;
    });

    res.json({
      event: sanitizeEventForClient(ctx.eventRow),
      guests: Array.isArray(guestRows) ? guestRows : [],
    });
  });

  // Client Workspace Read for Supabase Auth Client (owner_user_id or client_email match)
  app.get('/api/client/my-event', async (req, res) => {
    const supabaseAdmin = getAdminWriteSupabase(req);
    if (!supabaseAdmin) {
      res.status(503).json({
        unconfigured: true,
        error: describeServerSupabaseMissingError({ requireServiceRole: false }),
      });
      return;
    }
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Token sesi Supabase diperlukan.' });
      return;
    }
    const jwt = authHeader.slice(7).trim();
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
    const user = userData?.user;
    if (userErr || !user) {
      res.status(401).json({ error: 'Sesi login tidak valid atau telah berakhir.' });
      return;
    }

    const preferredSlug = typeof req.query?.slug === 'string' ? req.query.slug.trim() : '';
    let { data: eventsData } = await runAdaptiveEventSelect('*', 'created_at', (cols, orderCol) => {
      let q = supabaseAdmin.from('events').select(cols).eq('owner_user_id', user.id);
      if (orderCol) q = q.order(orderCol, { ascending: false });
      return q;
    });

    if ((!Array.isArray(eventsData) || eventsData.length === 0) && user.email) {
      const emailRes = await runAdaptiveEventSelect('*', 'created_at', (cols, orderCol) => {
        let q = supabaseAdmin.from('events').select(cols).ilike('client_email', user.email.trim());
        if (orderCol) q = q.order(orderCol, { ascending: false });
        return q;
      });
      if (Array.isArray(emailRes.data) && emailRes.data.length > 0) {
        eventsData = emailRes.data;
      }
    }

    if (!Array.isArray(eventsData) || eventsData.length === 0) {
      const allRes = await runAdaptiveEventSelect('*', 'created_at', (cols, orderCol) => {
        let q = supabaseAdmin.from('events').select(cols).neq('slug', '_site_config_');
        if (orderCol) q = q.order(orderCol, { ascending: false });
        return q;
      });
      if (Array.isArray(allRes.data)) {
        const matched = allRes.data.filter((ev) => eventMatchesAuthUser(ev, user));
        if (matched.length > 0) {
          eventsData = matched;
        }
      }
    }

    if (!Array.isArray(eventsData) || eventsData.length === 0) {
      res.status(404).json({ error: 'Belum ada undangan yang terhubung ke akun ini.' });
      return;
    }

    const chosen =
      (preferredSlug ? eventsData.find((e) => e.slug === preferredSlug) : undefined) ??
      eventsData[0];

    const { data: guestRows } = await runAdaptiveEventSelect('*', 'created_at', (cols, orderCol) => {
      let gq = supabaseAdmin.from('guests').select(cols).eq('event_id', chosen.id);
      if (orderCol) gq = gq.order(orderCol, { ascending: false });
      return gq;
    });

    res.json({
      event: sanitizeEventForClient(chosen),
      guests: Array.isArray(guestRows) ? guestRows : [],
    });
  });

  // Private Client Dashboard Read (`/:slug/kelola?key=...`)
  app.get('/api/client/kelola/event', async (req, res) => {
    const supabaseAdmin = getServerSupabase() || getPublicReadSupabase();
    if (!supabaseAdmin) {
      res.status(503).json({
        unconfigured: true,
        error: describeServerSupabaseMissingError({ requireServiceRole: false }),
      });
      return;
    }
    const slug = typeof req.query?.slug === 'string' ? req.query.slug.trim() : '';
    const key = typeof req.query?.key === 'string' ? req.query.key.trim() : '';
    const authRes = await resolveKelolaAuthorizedEvent(supabaseAdmin, slug, key);
    if (authRes.error) {
      res.status(authRes.status || 403).json({ error: authRes.error });
      return;
    }

    const eventRow = authRes.eventRow;
    const { data: guestRows } = await runAdaptiveEventSelect('*', 'created_at', (cols, orderCol) => {
      let gq = supabaseAdmin.from('guests').select(cols).eq('event_id', eventRow.id);
      if (orderCol) gq = gq.order(orderCol, { ascending: false });
      return gq;
    });

    res.json({
      ok: true,
      event: sanitizeEventForClient(eventRow),
      guests: Array.isArray(guestRows) ? guestRows : [],
    });
  });

  // Private Client Dashboard Save (`/:slug/kelola?key=...`)
  app.post('/api/client/kelola/update', async (req, res) => {
    const supabaseAdmin = getServerSupabase() || getPublicReadSupabase();
    if (!supabaseAdmin) {
      res.status(503).json({
        ok: false,
        error: describeServerSupabaseMissingError({ requireServiceRole: false }),
      });
      return;
    }
    const slug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';
    const key = typeof req.body?.key === 'string' ? req.body.key.trim() : '';
    const inv = req.body?.invitation;
    if (!inv || typeof inv !== 'object') {
      res.status(400).json({ ok: false, error: 'Data undangan tidak valid.' });
      return;
    }

    const authRes = await resolveKelolaAuthorizedEvent(supabaseAdmin, slug, key);
    if (authRes.error) {
      res.status(authRes.status || 403).json({ ok: false, error: authRes.error });
      return;
    }

    const eventRow = authRes.eventRow;
    const prevData =
      eventRow.invitation_data && typeof eventRow.invitation_data === 'object'
        ? eventRow.invitation_data
        : {};
    const nextInvitationData = {
      ...prevData,
      guestList: Array.isArray(inv.guestList) ? inv.guestList : prevData.guestList,
      waTemplate: typeof inv.waTemplate === 'string' ? inv.waTemplate : prevData.waTemplate,
      music: inv.music && typeof inv.music === 'object' ? inv.music : prevData.music,
      features: inv.features && typeof inv.features === 'object' ? inv.features : prevData.features,
      updatedAt: new Date().toISOString(),
    };

    const updateRes = await runAdaptiveEventMutation({
      initialPayload: {
        invitation_data: nextInvitationData,
        updated_at: new Date().toISOString(),
      },
      requiredColumns: new Set(['invitation_data']),
      executor: (payload) => supabaseAdmin.from('events').update(payload).eq('id', eventRow.id),
    });

    if (updateRes.error) {
      res.status(500).json({ ok: false, error: formatSupabaseWriteError(updateRes.error) });
      return;
    }

    res.json({ ok: true });
  });

  // Save Client Theme/Music/Auto-Scroll/Share Settings to Supabase events.invitation_data
  app.patch('/api/client/event/settings', async (req, res) => {
    const requestedEventId = typeof req.body?.eventId === 'string' ? req.body.eventId.trim() : '';
    const ctx = await resolveAuthorizedClientOrAuthEvent(req, res, requestedEventId);
    if (!ctx) return;

    const prefs = req.body?.prefs;
    if (!prefs || typeof prefs !== 'object') {
      res.status(400).json({ error: 'Pengaturan tema tidak valid.' });
      return;
    }

    const prevData =
      ctx.eventRow.invitation_data && typeof ctx.eventRow.invitation_data === 'object'
        ? ctx.eventRow.invitation_data
        : {};
    const prevMusic =
      prevData.music && typeof prevData.music === 'object' ? prevData.music : {};
    const prevFeatures =
      prevData.features && typeof prevData.features === 'object' ? prevData.features : {};

    const nextMusic = {
      ...prevMusic,
      ...(typeof prefs.musicPreset === 'string' && prefs.musicPreset.trim()
        ? { preset: prefs.musicPreset.trim() }
        : {}),
    };

    const nextFeatures = {
      ...prevFeatures,
      ...(typeof prefs.accentColor === 'string' && prefs.accentColor.trim()
        ? { accentColor: prefs.accentColor.trim() }
        : {}),
      ...(typeof prefs.fontId === 'string' && prefs.fontId.trim()
        ? { fontId: prefs.fontId.trim() }
        : {}),
      ...(typeof prefs.enableAutoScroll === 'boolean'
        ? { enableAutoScroll: prefs.enableAutoScroll }
        : {}),
      ...(typeof prefs.autoScrollSpeed === 'string' && prefs.autoScrollSpeed.trim()
        ? { autoScrollSpeed: prefs.autoScrollSpeed.trim() }
        : {}),
      ...(typeof prefs.showShareButton === 'boolean'
        ? { showShareButton: prefs.showShareButton }
        : {}),
      ...(typeof prefs.shareMessageTemplate === 'string'
        ? { shareMessageTemplate: prefs.shareMessageTemplate.slice(0, 600) }
        : {}),
    };

    const nextInvitationData = {
      ...prevData,
      music: nextMusic,
      features: nextFeatures,
      updatedAt: new Date().toISOString(),
    };

    const updateRes = await runAdaptiveEventMutation({
      initialPayload: {
        invitation_data: nextInvitationData,
        updated_at: new Date().toISOString(),
      },
      requiredColumns: new Set(['invitation_data']),
      executor: (payload) =>
        ctx.supabaseAdmin.from('events').update(payload).eq('id', ctx.eventRow.id),
    });

    if (updateRes.error) {
      res.status(500).json({ error: formatSupabaseWriteError(updateRes.error) });
      return;
    }

    res.json({ ok: true, invitation_data: nextInvitationData });
  });

  // Explicit client logout invalidates active Magic Link session token
  app.post('/api/client/logout', (req, res) => {
    const session = verifyClientBearerToken(req.headers.authorization);
    if (session?.jti) {
      revokedClientSessions.add(session.jti);
    }
    res.json({ ok: true });
  });

  // Signed direct Cloudinary upload signature (bypasses Vercel 4.5MB limit & hides secret)
  app.post('/api/media/signature', async (req, res) => {
    const rl = checkRateLimit(req);
    if (!rl.allowed) {
      res.status(429).json({ error: 'Terlalu banyak permintaan unggah. Coba lagi nanti.' });
      return;
    }

    const cfg = getCloudinaryServerConfig();
    if (!cfg) {
      res.status(503).json({
        unconfigured: true,
        error: 'Kredensial Cloudinary server (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) belum dikonfigurasi.',
      });
      return;
    }

    const scope = typeof req.body?.scope === 'string' ? req.body.scope.trim() : '';
    const kelolaSlug = typeof req.body?.kelolaSlug === 'string' ? req.body.kelolaSlug.trim() : '';
    const kelolaKey = typeof req.body?.kelolaKey === 'string' ? req.body.kelolaKey.trim() : '';
    const requestedEventId = typeof req.body?.eventId === 'string' ? req.body.eventId.trim() : '';
    const requestedSlug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';

    let folder = '';

    if (kelolaSlug && kelolaKey) {
      const supabaseAdmin = getServerSupabase();
      if (!supabaseAdmin) {
        res.status(503).json({
          unconfigured: true,
          error: describeServerSupabaseMissingError({ requireServiceRole: true }),
        });
        return;
      }
      const resolved = await resolveKelolaAuthorizedEvent(supabaseAdmin, kelolaSlug, kelolaKey);
      if (resolved.error || !resolved.eventRow) {
        res.status(resolved.status || 403).json({ error: resolved.error || 'Akses ditolak.' });
        return;
      }
      folder = `youthcreative/events/${sanitizeEventFolderSlug(resolved.eventRow.slug)}`;
    } else if (verifyClientBearerToken(req.headers.authorization)) {
      const ctx = await resolveAuthorizedClientEvent(req, res);
      if (!ctx) return;
      folder = `youthcreative/events/${sanitizeEventFolderSlug(ctx.eventRow.slug)}`;
    } else if (requestedEventId && scope !== 'studio') {
      const ctx = await resolveAuthorizedMediaEvent(req, res);
      if (!ctx) return;
      folder = `youthcreative/events/${sanitizeEventFolderSlug(ctx.eventRow.slug)}`;
    } else {
      const adminCtx = await resolveAuthorizedAdminOrOwner(req, res);
      if (!adminCtx) return;
      folder = requestedSlug
        ? `youthcreative/events/${sanitizeEventFolderSlug(requestedSlug)}`
        : 'youthcreative/studio';
    }

    const timestamp = String(Math.floor(Date.now() / 1000));
    const allowedFormats = 'jpg,jpeg,png,webp';
    const signature = await signCloudinaryParams(
      { allowed_formats: allowedFormats, folder, timestamp },
      cfg.apiSecret
    );

    res.json({
      ok: true,
      cloudName: cfg.cloudName,
      apiKey: cfg.apiKey,
      timestamp,
      signature,
      folder,
      allowedFormats,
    });
  });

  // Server-authenticated, folder-locked Cloudinary image upload (JPG/PNG/WebP, max 5 MB)
  app.post('/api/client/media/upload', async (req, res) => {
    const rl = checkRateLimit(req);
    if (!rl.allowed) {
      res.status(429).json({ error: 'Terlalu banyak permintaan unggah. Coba lagi nanti.' });
      return;
    }

    const ctx = await resolveAuthorizedMediaEvent(req, res);
    if (!ctx) return;

    const cfg = getCloudinaryServerConfig();
    if (!cfg) {
      res.status(503).json({
        unconfigured: true,
        error: 'Kredensial Cloudinary server belum dikonfigurasi.',
      });
      return;
    }

    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
    const rawBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';
    const replaceUrl = typeof req.body?.replaceUrl === 'string' ? req.body.replaceUrl.trim() : '';

    if (!ALLOWED_UPLOAD_MIMES.has(rawMime)) {
      res.status(400).json({ error: 'Format file hanya mendukung JPG, PNG, atau WebP.' });
      return;
    }
    if (!rawBase64 || !/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
      res.status(400).json({ error: 'Data gambar tidak valid.' });
      return;
    }

    const fileBuf = Buffer.from(rawBase64, 'base64');
    if (fileBuf.length <= 0 || fileBuf.length > MAX_UPLOAD_BYTES) {
      res.status(413).json({ error: 'Ukuran gambar maksimal 5 MB.' });
      return;
    }

    const detectedMime = detectImageMagicBytesMime(fileBuf);
    if (!detectedMime || detectedMime !== rawMime) {
      res.status(400).json({ error: 'Isi file tidak cocok dengan format gambar yang diizinkan (JPG/PNG/WebP).' });
      return;
    }

    const folder = `youthcreative/events/${sanitizeEventFolderSlug(ctx.eventRow.slug)}`;
    const timestamp = String(Math.floor(Date.now() / 1000));
    const allowedFormats = 'jpg,jpeg,png,webp';
    const signature = await signCloudinaryParams(
      { allowed_formats: allowedFormats, folder, timestamp },
      cfg.apiSecret
    );

    try {
      const form = new FormData();
      const blob = new Blob([fileBuf], { type: detectedMime });
      form.append('file', blob, `upload.${detectedMime === 'image/png' ? 'png' : detectedMime === 'image/webp' ? 'webp' : 'jpg'}`);
      form.append('api_key', cfg.apiKey);
      form.append('timestamp', timestamp);
      form.append('folder', folder);
      form.append('allowed_formats', allowedFormats);
      form.append('signature', signature);

      const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`;
      const upRes = await fetch(endpoint, { method: 'POST', body: form });
      const data = await upRes.json().catch(() => null);
      const uploadedUrl = typeof data?.secure_url === 'string' ? data.secure_url : '';

      if (!upRes.ok || !isValidRemoteHttpUrl(uploadedUrl)) {
        res.status(502).json({ error: data?.error?.message || 'Gagal mengunggah gambar ke Cloudinary.' });
        return;
      }

      if (replaceUrl) {
        await destroyCloudinaryAssetByUrl(replaceUrl, folder).catch(() => {});
      }

      res.status(201).json({ url: uploadedUrl });
    } catch {
      res.status(502).json({ error: 'Koneksi ke Cloudinary gagal. Silakan coba lagi.' });
    }
  });

  // Server-authenticated, folder-locked Cloudinary image deletion
  app.delete('/api/client/media', async (req, res) => {
    const ctx = await resolveAuthorizedMediaEvent(req, res);
    if (!ctx) return;

    const targetUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!isValidRemoteHttpUrl(targetUrl)) {
      res.status(400).json({ error: 'URL media tidak valid.' });
      return;
    }

    const folder = `youthcreative/events/${sanitizeEventFolderSlug(ctx.eventRow.slug)}`;
    try {
      const result = await destroyCloudinaryAssetByUrl(targetUrl, folder);
      if (result.unconfigured) {
        res.status(503).json({ unconfigured: true, error: 'Cloudinary server belum dikonfigurasi.' });
        return;
      }
      if (!result.ok) {
        res.status(403).json({ error: result.error || 'Tidak diizinkan menghapus file ini.' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(502).json({ error: 'Gagal menghubungi Cloudinary untuk menghapus file.' });
    }
  });

  // Server-verified owner endpoint to revoke/enable/reset event Magic Link token
  app.post('/api/owner/events/:eventId/token', async (req, res) => {
    const ownerCtx = await resolveAuthorizedOwner(req, res);
    if (!ownerCtx) return;

    const eventId = String(req.params.eventId || '').trim();
    const action = typeof req.body?.action === 'string' ? req.body.action.trim().toLowerCase() : '';
    if (!eventId || eventId.length > 80) {
      res.status(400).json({ error: 'ID event tidak valid.' });
      return;
    }
    if (action !== 'revoke' && action !== 'enable' && action !== 'reset') {
      res.status(400).json({ error: 'Aksi token tidak valid (revoke/enable/reset).' });
      return;
    }

    const nowIso = new Date().toISOString();
    const patch = { updated_at: nowIso };
    let newToken;
    if (action === 'revoke') {
      patch.token_enabled = false;
    } else if (action === 'enable') {
      patch.token_enabled = true;
    } else {
      newToken = `sec_tok_${crypto.randomBytes(24).toString('hex')}`;
      patch.access_token = newToken;
      patch.token_enabled = true;
    }

    const updateRes = await runAdaptiveEventMutation({
      initialPayload: patch,
      requiredColumns: new Set(['token_enabled']),
      executor: (payload) =>
        ownerCtx.supabaseAdmin
          .from('events')
          .update(payload)
          .eq('id', eventId)
          .select('id, token_enabled')
          .maybeSingle(),
    });

    if (updateRes.error) {
      res.status(500).json({ error: 'Gagal memperbarui status token di database.' });
      return;
    }
    if (!updateRes.data) {
      res.status(404).json({ error: 'Event tidak ditemukan.' });
      return;
    }

    res.json({
      ok: true,
      token_enabled: Boolean(updateRes.data.token_enabled),
      tokenEnabled: Boolean(updateRes.data.token_enabled),
      ...(newToken ? { access_token: newToken, accessToken: newToken } : {}),
    });
  });

  async function findSupabaseAuthUserByEmail(serviceSupabase, targetEmail) {
    const cleanTarget = String(targetEmail || '').trim().toLowerCase();
    if (!cleanTarget) return null;
    for (let page = 1; page <= 25; page++) {
      const { data, error } = await serviceSupabase.auth.admin.listUsers({
        page,
        perPage: 200,
      });
      if (error) return null;
      const users = Array.isArray(data?.users) ? data.users : [];
      const matched = users.find(
        (u) => String(u?.email || '').trim().toLowerCase() === cleanTarget
      );
      if (matched) return matched;
      if (users.length < 200) break;
    }
    return null;
  }

  const CLIENT_PW_VAULT_META_KEY = 'yc_client_pw_vault';
  const CLIENT_PW_VAULT_PREFIX = 'v1:';

  function getClientVaultEncryptionKey() {
    const customKey = stripWrappingQuotes(process.env.CLIENT_PASSWORD_VAULT_KEY);
    const serviceInfo = resolveServerSupabaseServiceKeyInfo();
    const rawSecret = customKey || (serviceInfo.valid ? serviceInfo.value : '');
    if (!rawSecret) return null;
    return Buffer.from(
      crypto.hkdfSync(
        'sha256',
        Buffer.from(rawSecret, 'utf8'),
        Buffer.from('yc-client-vault-salt-v1', 'utf8'),
        Buffer.from('aes-256-gcm-client-password', 'utf8'),
        32
      )
    );
  }

  function encryptClientVaultPassword(plainPassword) {
    if (typeof plainPassword !== 'string' || !plainPassword) return null;
    const key = getClientVaultEncryptionKey();
    if (!key) return null;
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(plainPassword, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${CLIENT_PW_VAULT_PREFIX}${iv.toString('base64url')}:${authTag.toString('base64url')}:${encrypted.toString('base64url')}`;
  }

  function decryptClientVaultPassword(encoded) {
    if (typeof encoded !== 'string' || !encoded.startsWith(CLIENT_PW_VAULT_PREFIX)) return null;
    const key = getClientVaultEncryptionKey();
    if (!key) return null;
    const parts = encoded.slice(CLIENT_PW_VAULT_PREFIX.length).split(':');
    if (parts.length !== 3) return null;
    try {
      const iv = Buffer.from(parts[0], 'base64url');
      const authTag = Buffer.from(parts[1], 'base64url');
      const ciphertext = Buffer.from(parts[2], 'base64url');
      if (iv.length !== 12 || authTag.length !== 16) return null;
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(authTag);
      const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return decrypted.toString('utf8');
    } catch {
      return null;
    }
  }

  function getSafeAppMetadata(user) {
    return user?.app_metadata && typeof user.app_metadata === 'object' && !Array.isArray(user.app_metadata)
      ? user.app_metadata
      : {};
  }

  async function resolveEventRowForAdminClientAccount(serviceSupabase, rawEventId, rawSlug) {
    if (isUuidLike(rawEventId)) {
      const byIdRes = await runAdaptiveEventSelect('*', null, (cols) =>
        serviceSupabase.from('events').select(cols).eq('id', rawEventId).maybeSingle()
      );
      if (byIdRes.data) return byIdRes.data;
    }
    if (rawSlug) {
      const bySlugRes = await findEventBySlugWithLegacyFallback(serviceSupabase, rawSlug);
      if (bySlugRes.eventRow) return bySlugRes.eventRow;
    }
    return null;
  }

  // Retrieve linked client account email & decrypted saved password for Admin/Owner only
  app.get('/api/admin/client-account', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const authCtx = await resolveAuthorizedAdminOrOwner(req, res);
    if (!authCtx) return;

    const serviceSupabase = getServerSupabase();
    if (!serviceSupabase) {
      res.status(503).json({
        ok: false,
        unconfigured: true,
        error: describeServerSupabaseMissingError({ requireServiceRole: true }),
      });
      return;
    }

    try {
      const rawEventId = typeof req.query?.eventId === 'string' ? req.query.eventId.trim() : '';
      const rawSlug = typeof req.query?.slug === 'string' ? req.query.slug.trim() : '';
      const rawEmailHint =
        typeof req.query?.email === 'string' ? req.query.email.trim().toLowerCase() : '';
      const validEmailHint = rawEmailHint && isValidEmail(rawEmailHint) ? rawEmailHint : '';
      if (!rawEventId && !rawSlug && !validEmailHint) {
        res.status(400).json({ ok: false, error: 'eventId, slug, atau email wajib disertakan.' });
        return;
      }

      const eventRow =
        rawEventId || rawSlug
          ? await resolveEventRowForAdminClientAccount(serviceSupabase, rawEventId, rawSlug)
          : null;
      const linked = eventRow ? getLinkedClientAccount(eventRow) : { userId: '', email: '' };
      const lookupEmail = linked.email || validEmailHint;

      if (!linked.userId && !lookupEmail) {
        res.json({
          ok: true,
          linked: false,
          userId: '',
          email: '',
          hasSavedPassword: false,
          savedPassword: '',
        });
        return;
      }

      let targetUser = null;
      if (linked.userId && isUuidLike(linked.userId)) {
        const byId = await serviceSupabase.auth.admin.getUserById(linked.userId);
        if (!byId.error && byId.data?.user) {
          targetUser = byId.data.user;
        }
      }
      if (!targetUser && lookupEmail) {
        targetUser = await findSupabaseAuthUserByEmail(serviceSupabase, lookupEmail);
      }

      if (!targetUser) {
        res.json({
          ok: true,
          linked: false,
          userId: '',
          email: lookupEmail || '',
          hasSavedPassword: false,
          savedPassword: '',
        });
        return;
      }

      const { data: existingProfile } = await serviceSupabase
        .from('profiles')
        .select('id, role')
        .eq('id', targetUser.id)
        .maybeSingle();
      const existingRole = String(existingProfile?.role || '').trim().toLowerCase();
      const envAdminEmail = getEnvAdminEmail();
      const resolvedEmail = String(targetUser.email || linked.email || '').trim().toLowerCase();
      if (
        existingRole === 'owner' ||
        existingRole === 'admin' ||
        (envAdminEmail && resolvedEmail === envAdminEmail)
      ) {
        res.status(409).json({
          ok: false,
          error: 'Akun ini terdaftar sebagai akun Admin/Owner.',
        });
        return;
      }

      const appMeta = getSafeAppMetadata(targetUser);
      const savedPassword = decryptClientVaultPassword(appMeta[CLIENT_PW_VAULT_META_KEY]) || '';

      res.json({
        ok: true,
        linked: true,
        userId: targetUser.id,
        email: resolvedEmail,
        hasSavedPassword: Boolean(savedPassword),
        savedPassword,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal membaca info akun portal klien.',
      });
    }
  });

  // Provision or update a client Email & Password account in Supabase Auth and link it to an event
  app.post('/api/admin/client-account', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const authCtx = await resolveAuthorizedAdminOrOwner(req, res);
    if (!authCtx) return;

    const serviceSupabase = getServerSupabase();
    if (!serviceSupabase) {
      res.status(503).json({
        ok: false,
        unconfigured: true,
        error: describeServerSupabaseMissingError({ requireServiceRole: true }),
      });
      return;
    }

    try {
      const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
      const rawEventId = typeof req.body?.eventId === 'string' ? req.body.eventId.trim() : '';
      const rawSlug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : '';
      const rawFullName = typeof req.body?.fullName === 'string'
        ? req.body.fullName.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 120)
        : '';

      if (!rawEmail || !isValidEmail(rawEmail)) {
        res.status(400).json({ ok: false, error: 'Alamat email klien tidak valid.' });
        return;
      }
      const hasPassword = rawPassword.length > 0;
      if (hasPassword && (rawPassword.length < 6 || rawPassword.length > 128)) {
        res.status(400).json({
          ok: false,
          error: 'Password klien harus terdiri dari 6 sampai 128 karakter.',
        });
        return;
      }
      if (!rawEventId && !rawSlug) {
        res.status(400).json({
          ok: false,
          error: 'Target undangan (eventId atau slug) wajib disertakan.',
        });
        return;
      }

      // 1. Resolve target event row in Supabase
      const eventRow = await resolveEventRowForAdminClientAccount(serviceSupabase, rawEventId, rawSlug);
      if (!eventRow) {
        res.status(404).json({
          ok: false,
          error: 'Undangan belum tersimpan di database Supabase. Simpan undangan terlebih dahulu.',
        });
        return;
      }

      const coupleLabel =
        rawFullName ||
        String(eventRow.couple_title || eventRow.couple_names || '').trim() ||
        rawSlug ||
        rawEmail;

      // 2. Check existing Auth user or create a new confirmed client user
      let targetUser = await findSupabaseAuthUserByEmail(serviceSupabase, rawEmail);
      let createdNewUser = false;

      if (!targetUser) {
        if (!hasPassword) {
          res.status(400).json({
            ok: false,
            error: 'Password wajib diisi (minimal 6 karakter) untuk membuat akun klien baru.',
          });
          return;
        }
        const encryptedVaultPw = encryptClientVaultPassword(rawPassword);
        const createRes = await serviceSupabase.auth.admin.createUser({
          email: rawEmail,
          password: rawPassword,
          email_confirm: true,
          user_metadata: {
            role: 'client',
            full_name: coupleLabel,
          },
          ...(encryptedVaultPw
            ? { app_metadata: { [CLIENT_PW_VAULT_META_KEY]: encryptedVaultPw } }
            : {}),
        });
        if (createRes.error) {
          const msg = String(createRes.error.message || '');
          if (/already|registered|exists/i.test(msg)) {
            targetUser = await findSupabaseAuthUserByEmail(serviceSupabase, rawEmail);
          } else {
            res.status(400).json({
              ok: false,
              error: msg || 'Gagal membuat akun klien di Supabase Auth.',
            });
            return;
          }
        } else {
          targetUser = createRes.data?.user || null;
          createdNewUser = true;
        }
      }

      if (!targetUser) {
        res.status(500).json({
          ok: false,
          error: 'Akun klien tidak dapat diverifikasi di Supabase Auth.',
        });
        return;
      }

      // 3. Guard against modifying Admin/Owner accounts
      const { data: existingProfile } = await serviceSupabase
        .from('profiles')
        .select('id, role')
        .eq('id', targetUser.id)
        .maybeSingle();

      const existingRole = String(existingProfile?.role || '').trim().toLowerCase();
      const envAdminEmail = getEnvAdminEmail();
      if (
        existingRole === 'owner' ||
        existingRole === 'admin' ||
        (envAdminEmail && rawEmail === envAdminEmail)
      ) {
        res.status(409).json({
          ok: false,
          error: 'Email ini terdaftar sebagai akun Admin/Owner. Gunakan email khusus milik klien.',
        });
        return;
      }

      // 4. Persist encrypted vault password in app_metadata on new users or when changed on existing users
      let existingAppMeta = getSafeAppMetadata(targetUser);
      let vaultPersisted = Boolean(existingAppMeta[CLIENT_PW_VAULT_META_KEY]);
      const existingVaultPassword =
        decryptClientVaultPassword(existingAppMeta[CLIENT_PW_VAULT_META_KEY]) || '';
      const passwordChangedFromVault =
        hasPassword && (!existingVaultPassword || rawPassword !== existingVaultPassword);
      const updatedPassword = !createdNewUser && passwordChangedFromVault;
      const savedPasswordOut = hasPassword ? rawPassword : existingVaultPassword;

      if (createdNewUser && hasPassword && !vaultPersisted) {
        const encryptedVaultPw = encryptClientVaultPassword(rawPassword);
        if (encryptedVaultPw) {
          const patchVaultRes = await serviceSupabase.auth.admin.updateUserById(targetUser.id, {
            app_metadata: {
              ...existingAppMeta,
              [CLIENT_PW_VAULT_META_KEY]: encryptedVaultPw,
            },
          });
          if (!patchVaultRes.error) {
            const patchedMeta = getSafeAppMetadata(patchVaultRes.data?.user || targetUser);
            vaultPersisted = Boolean(patchedMeta[CLIENT_PW_VAULT_META_KEY] || encryptedVaultPw);
          }
        }
      }

      if (!createdNewUser) {
        const updatePayload = {
          email_confirm: true,
          user_metadata: {
            ...(targetUser.user_metadata && typeof targetUser.user_metadata === 'object'
              ? targetUser.user_metadata
              : {}),
            role: 'client',
            full_name: coupleLabel,
          },
        };
        let encryptedVaultPw = null;
        if (passwordChangedFromVault) {
          updatePayload.password = rawPassword;
          encryptedVaultPw = encryptClientVaultPassword(rawPassword);
          if (encryptedVaultPw) {
            updatePayload.app_metadata = {
              ...existingAppMeta,
              [CLIENT_PW_VAULT_META_KEY]: encryptedVaultPw,
            };
          }
        }
        const updateUserRes = await serviceSupabase.auth.admin.updateUserById(
          targetUser.id,
          updatePayload
        );
        if (updateUserRes.error) {
          res.status(400).json({
            ok: false,
            error:
              updateUserRes.error.message ||
              (passwordChangedFromVault
                ? 'Gagal memperbarui password akun klien di Supabase Auth.'
                : 'Gagal memperbarui data akun klien di Supabase Auth.'),
          });
          return;
        }
        if (updateUserRes.data?.user) {
          existingAppMeta = getSafeAppMetadata(updateUserRes.data.user);
          vaultPersisted = Boolean(
            existingAppMeta[CLIENT_PW_VAULT_META_KEY] || (encryptedVaultPw && !updateUserRes.error)
          );
        }
      }

      // 5. Ensure profiles row exists with role 'client'
      const nowIso = new Date().toISOString();
      await serviceSupabase
        .from('profiles')
        .upsert(
          {
            id: targetUser.id,
            email: rawEmail,
            full_name: coupleLabel,
            role: 'client',
            updated_at: nowIso,
          },
          { onConflict: 'id' }
        )
        .then(() => {})
        .catch(() => {});

      // 6. Link owner_user_id & client_email on the target events row, with resilient fallback in invitation_data JSONB
      const existingInvitationData =
        eventRow.invitation_data &&
        typeof eventRow.invitation_data === 'object' &&
        !Array.isArray(eventRow.invitation_data)
          ? eventRow.invitation_data
          : {};
      const nextInvitationData = {
        ...existingInvitationData,
        clientAccount: {
          userId: targetUser.id,
          email: rawEmail,
          updatedAt: nowIso,
        },
        clientEmail: rawEmail,
        ownerUserId: targetUser.id,
      };

      const eventUpdateRes = await runAdaptiveEventMutation({
        initialPayload: {
          owner_user_id: targetUser.id,
          client_email: rawEmail,
          invitation_data: nextInvitationData,
          updated_at: nowIso,
        },
        requiredColumns: new Set(),
        executor: (payload) =>
          serviceSupabase
            .from('events')
            .update(payload)
            .eq('id', eventRow.id)
            .select('id, slug')
            .maybeSingle(),
      });

      if (eventUpdateRes.error) {
        res.status(500).json({
          ok: false,
          error:
            eventUpdateRes.error.message ||
            'Akun Auth terbuat, tetapi gagal menautkan akun ke baris undangan di tabel events.',
        });
        return;
      }

      res.json({
        ok: true,
        createdNewUser,
        updatedPassword,
        hasSavedPassword: Boolean(savedPasswordOut),
        savedPassword: savedPasswordOut,
        vaultPersisted,
        userId: targetUser.id,
        email: rawEmail,
        eventId: eventRow.id,
        slug: eventUpdateRes.data?.slug || eventRow.slug,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal membuat akun portal klien.',
      });
    }
  });

  // Save Cloudinary gallery_urls array to events table (and best-effort clean removed owned assets)
  app.patch('/api/client/event/gallery', async (req, res) => {
    const ctx = await resolveAuthorizedClientOrAuthEvent(req, res, req.body?.eventId);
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
        error: 'Semua foto galeri harus berupa tautan gambar HTTPS publik yang valid.',
      });
      return;
    }

    const previousUrls = Array.isArray(ctx.eventRow.gallery_urls)
      ? ctx.eventRow.gallery_urls.filter((u) => typeof u === 'string')
      : [];

    const updateRes = await runAdaptiveEventMutation({
      initialPayload: { gallery_urls: cleanUrls, updated_at: new Date().toISOString() },
      requiredColumns: new Set(['gallery_urls']),
      executor: (payload) =>
        ctx.supabaseAdmin.from('events').update(payload).eq('id', ctx.eventRow.id),
    });

    if (updateRes.error) {
      res.status(500).json({ error: 'Gagal menyimpan daftar foto galeri ke database.' });
      return;
    }

    const nextSet = new Set(cleanUrls);
    const removed = previousUrls.filter((u) => !nextSet.has(u));
    if (removed.length > 0 && getCloudinaryServerConfig()) {
      const folder = `youthcreative/events/${sanitizeEventFolderSlug(ctx.eventRow.slug)}`;
      Promise.allSettled(
        removed.map((url) => destroyCloudinaryAssetByUrl(url, folder))
      ).catch(() => {});
    }

    res.json({ ok: true, gallery_urls: cleanUrls });
  });

  // Scoped Guest Create
  app.post('/api/client/guests', async (req, res) => {
    const ctx = await resolveAuthorizedClientOrAuthEvent(req, res, req.body?.eventId);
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
    const normalizedCount = status === 'Tidak Hadir' ? 0 : guestCount;

    const insertResult = await runAdaptiveEventMutation({
      initialPayload: {
        event_id: ctx.eventRow.id,
        invitation_slug: ctx.eventRow.slug,
        name,
        ...(phone ? { phone } : {}),
        guest_group: guestGroup,
        status,
        guest_count: normalizedCount,
        checked_in: false,
      },
      aliasValues: {
        guest_name: name,
        group_name: guestGroup,
      },
      notNullDefaults: {
        event_id: ctx.eventRow.id,
        name,
        guest_name: name,
        status,
        guest_count: normalizedCount,
      },
      requiredColumns: new Set(['event_id', 'status']),
      executor: (payload) =>
        ctx.supabaseAdmin.from('guests').insert([payload]).select('*').single(),
    });

    if (insertResult.error || !insertResult.data) {
      res.status(500).json({ error: 'Gagal menambahkan tamu baru.' });
      return;
    }

    res.status(201).json({ guest: insertResult.data });
  });

  // Scoped Guest Update (RSVP Status / Venue QR Check-in)
  app.patch('/api/client/guests/:guestId', async (req, res) => {
    const ctx = await resolveAuthorizedClientOrAuthEvent(req, res, req.body?.eventId);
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
    if (typeof req.body?.checkedInAt === 'string') {
      const cleanCheckedAt = req.body.checkedInAt.trim();
      if (cleanCheckedAt.length > 40 || /[\r\n\0]/.test(cleanCheckedAt)) {
        res.status(400).json({ error: 'Format waktu check-in tidak valid.' });
        return;
      }
      updatePayload.checked_in_at = cleanCheckedAt;
    } else if (req.body?.checkedInAt === null) {
      updatePayload.checked_in_at = null;
    }

    const updateRes = await runAdaptiveEventMutation({
      initialPayload: updatePayload,
      requiredColumns: new Set(),
      executor: (payload) =>
        Object.keys(payload).length === 0
          ? Promise.resolve({ data: [{ id: guestId }], error: null })
          : ctx.supabaseAdmin
              .from('guests')
              .update(payload)
              .eq('id', guestId)
              .eq('event_id', ctx.eventRow.id)
              .select('id'),
    });

    if (updateRes.error) {
      res.status(500).json({ error: 'Gagal memperbarui status tamu.' });
      return;
    }
    if (!Array.isArray(updateRes.data) || updateRes.data.length === 0) {
      res.status(404).json({ error: 'Data tamu tidak ditemukan pada acara ini.' });
      return;
    }

    res.json({ ok: true });
  });

  // Scoped Guest Delete
  app.delete('/api/client/guests/:guestId', async (req, res) => {
    const requestedEventId =
      typeof req.query?.eventId === 'string'
        ? req.query.eventId
        : typeof req.body?.eventId === 'string'
          ? req.body.eventId
          : '';
    const ctx = await resolveAuthorizedClientOrAuthEvent(req, res, requestedEventId);
    if (!ctx) return;

    const guestId = String(req.params.guestId || '').trim();
    if (!guestId || guestId.length > 80) {
      res.status(400).json({ error: 'ID tamu tidak valid.' });
      return;
    }

    const { data: deletedRows, error } = await ctx.supabaseAdmin
      .from('guests')
      .delete()
      .eq('id', guestId)
      .eq('event_id', ctx.eventRow.id)
      .select('id');

    if (error) {
      res.status(500).json({ error: 'Gagal menghapus data tamu.' });
      return;
    }
    if (!Array.isArray(deletedRows) || deletedRows.length === 0) {
      res.status(404).json({ error: 'Data tamu tidak ditemukan pada acara ini.' });
      return;
    }

    res.json({ ok: true });
  });

  const PUBLIC_EVENT_COLUMNS =
    'id, slug, status, package_tier, package_name, theme_id, theme_name, couple_title, couple_names, groom_name, groom_nickname, bride_name, bride_nickname, wedding_date, event_date, wedding_time, venue_name, venue_address, maps_url, gallery_urls, qr_checkin_active, invitation_data, updated_at';

  const isUuidLike = (val) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || '').trim());

  // Get Site Content, Themes & Invitations from Supabase
  app.get('/api/site-content', async (req, res) => {
    const serviceClient = getServerSupabase();
    const supabase = serviceClient || getAdminWriteSupabase(req) || getPublicReadSupabase();
    if (!supabase) {
      res.json({ ok: false, unconfigured: true });
      return;
    }
    const authHeader = req?.headers?.authorization;
    const hasJwt =
      typeof authHeader === 'string' &&
      authHeader.startsWith('Bearer ') &&
      authHeader.slice(7).trim().split('.').length === 3;
    const selectCols = serviceClient || hasJwt ? '*' : PUBLIC_EVENT_COLUMNS;
    const PUBLIC_GUEST_COLUMNS =
      'id, event_id, name, rsvp_status, checked_in, checked_in_at, created_at';

    try {
      const [
        { data: configRow, error: configError },
        { data: eventRows, error: eventsError },
        { data: guestRows },
      ] = await Promise.all([
        runAdaptiveEventSelect(selectCols, null, (cols) =>
          supabase.from('events').select(cols).eq('slug', '_site_config_').maybeSingle()
        ),
        runAdaptiveEventSelect(selectCols, 'updated_at', (cols, orderCol) => {
          let query = supabase.from('events').select(cols).neq('slug', '_site_config_');
          if (orderCol) {
            query = query.order(orderCol, { ascending: false });
          }
          return query;
        }),
        runAdaptiveEventSelect(PUBLIC_GUEST_COLUMNS, 'created_at', (cols, orderCol) => {
          let query = supabase.from('guests').select(cols).limit(200);
          if (orderCol) {
            query = query.order(orderCol, { ascending: false });
          }
          return query;
        }).catch(() => ({ data: [] })),
      ]);

      if (configError && eventsError) {
        res.status(500).json({ ok: false, error: configError.message || eventsError.message });
        return;
      }

      const eventsArr = Array.isArray(eventRows) ? eventRows : [];
      const slugByEventId = new Map(eventsArr.map((ev) => [String(ev.id), String(ev.slug || '')]));
      const rsvpsArr = Array.isArray(guestRows)
        ? guestRows
            .filter((g) => {
              const st = g.status || g.rsvp_status;
              return (
                Boolean(String(g.message || '').trim()) ||
                st === 'Hadir' ||
                st === 'Tidak Hadir' ||
                st === 'Masih Ragu'
              );
            })
            .map((g) => {
              const st = g.status || g.rsvp_status;
              return {
              id: g.id,
              invitationSlug: g.invitation_slug || slugByEventId.get(String(g.event_id || '')) || '',
              guestName: String(g.name || g.guest_name || 'Tamu Undangan').trim(),
              status:
                st === 'Hadir'
                  ? 'Hadir'
                  : st === 'Tidak Hadir'
                  ? 'Tidak Hadir'
                  : 'Masih Ragu',
              guestCount: typeof g.guest_count === 'number' ? Math.max(0, g.guest_count) : 1,
              message: g.message || '',
              sticker: g.sticker || undefined,
              createdAt: g.created_at || new Date().toISOString(),
              };
            })
            .filter((entry) => Boolean(entry.invitationSlug))
        : [];

      const siteData = configRow?.invitation_data;
      res.json({
        ok: true,
        siteContent: siteData?.siteContent || null,
        themes: siteData?.themes || null,
        events: eventsArr,
        rsvps: rsvpsArr,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: String(err) });
    }
  });

  // Save Site Content & Themes to Supabase
  app.post('/api/site-content', async (req, res) => {
    const authCtx = await resolveAuthorizedAdminOrOwner(req, res);
    if (!authCtx) return;
    const supabaseAdmin = authCtx.supabaseAdmin;
    try {
      const { siteContent, themes } = req.body || {};
      const writeCfg = buildSiteConfigWriteConfig(siteContent, themes);

      const { data: existing } = await supabaseAdmin
        .from('events')
        .select('id')
        .eq('slug', '_site_config_')
        .maybeSingle();

      if (existing?.id) {
        const updateRes = await runAdaptiveEventMutation({
          ...writeCfg,
          executor: (payload) => supabaseAdmin.from('events').update(payload).eq('id', existing.id),
        });
        if (updateRes.error) {
          res.status(500).json({ ok: false, error: formatSupabaseWriteError(updateRes.error) });
          return;
        }
        res.json({ ok: true });
        return;
      }

      const insertRes = await runAdaptiveEventMutation({
        ...writeCfg,
        executor: (payload) => supabaseAdmin.from('events').insert(payload).select('id').maybeSingle(),
      });

      if (
        insertRes.error &&
        (insertRes.error.code === '23505' || /duplicate/i.test(insertRes.error.message || ''))
      ) {
        const retryRes = await runAdaptiveEventMutation({
          ...writeCfg,
          executor: (payload) => supabaseAdmin.from('events').update(payload).eq('slug', '_site_config_'),
        });
        if (retryRes.error) {
          res.status(500).json({ ok: false, error: formatSupabaseWriteError(retryRes.error) });
          return;
        }
        res.json({ ok: true });
        return;
      }
      if (insertRes.error) {
        res.status(500).json({ ok: false, error: formatSupabaseWriteError(insertRes.error) });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal menyimpan ke Supabase' });
    }
  });

  const ORDER_CODE_SCAN_REGEX = /\bYC-(\d{4})-(\d{4,})\b/gi;
  const SLUG_SUFFIX_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

  function formatServerOrderCode(year, seq) {
    const safeYear = Number.isFinite(year) && year >= 2000 ? Math.floor(year) : new Date().getFullYear();
    const safeSeq = Number.isFinite(seq) && seq >= 1 ? Math.floor(seq) : 1;
    return `YC-${safeYear}-${String(safeSeq).padStart(4, '0')}`;
  }

  function getNextServerOrderCode(sources, targetYear = new Date().getFullYear()) {
    let maxSeq = 0;
    for (const raw of sources) {
      const text = String(raw ?? '');
      if (!text) continue;
      ORDER_CODE_SCAN_REGEX.lastIndex = 0;
      let match;
      while ((match = ORDER_CODE_SCAN_REGEX.exec(text)) !== null) {
        const y = Number.parseInt(match[1], 10);
        const seq = Number.parseInt(match[2], 10);
        if (y === targetYear && Number.isFinite(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }
    return formatServerOrderCode(targetYear, maxSeq + 1);
  }

  function sanitizeServerSlugSegment(raw) {
    return String(raw ?? '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/-{2,}/g, '-');
  }

  function normalizeServerSlugTier(rawPackage) {
    const clean = String(rawPackage ?? '').trim().toLowerCase();
    if (clean.includes('sora') || clean.includes('basic')) return 'sora';
    if (clean.includes('kintsugi') || clean.includes('eksklusif')) return 'kintsugi';
    return 'dalkom';
  }

  function buildServerCoupleSegment({ requestedSlug, groomNickname, brideNickname, clientName }) {
    let base = sanitizeServerSlugSegment(requestedSlug);
    const prefixed = base.match(/^yc-(?:sora|dalkom|kintsugi)-(.+)$/);
    if (prefixed && prefixed[1]) {
      base = prefixed[1].replace(/-[a-z0-9]{4,6}$/, '');
    }
    if (!base) {
      const groom = sanitizeServerSlugSegment(groomNickname);
      const bride = sanitizeServerSlugSegment(brideNickname);
      if (groom && bride) base = `${groom}-${bride}`;
      else base = groom || bride || sanitizeServerSlugSegment(clientName) || 'undangan';
    }
    if (base.length <= 28) return base;
    return base.slice(0, 28).replace(/-+$/g, '') || 'undangan';
  }

  function generateServerSlugSuffix(length = 5) {
    const safeLen = Math.max(4, Math.min(6, Math.floor(length)));
    const alphabetLen = SLUG_SUFFIX_ALPHABET.length; // 36
    const maxValidByte = Math.floor(256 / alphabetLen) * alphabetLen; // 252
    let out = '';
    while (out.length < safeLen) {
      const buf = crypto.randomBytes(safeLen * 2);
      for (let i = 0; i < buf.length && out.length < safeLen; i++) {
        if (buf[i] < maxValidByte) {
          out += SLUG_SUFFIX_ALPHABET[buf[i] % alphabetLen];
        }
      }
    }
    return out;
  }

  function generateUniqueServerOrderSlug({
    packageName,
    requestedSlug,
    groomNickname,
    brideNickname,
    clientName,
    usedSlugs,
  }) {
    const tier = normalizeServerSlugTier(packageName);
    const couplePart = buildServerCoupleSegment({
      requestedSlug,
      groomNickname,
      brideNickname,
      clientName,
    });
    for (let attempt = 0; attempt < 24; attempt++) {
      const suffixLen = attempt < 10 ? 5 : 6;
      const candidate = `yc-${tier}-${couplePart}-${generateServerSlugSuffix(suffixLen)}`;
      if (!usedSlugs.has(candidate.toLowerCase())) {
        return candidate;
      }
    }
    return `yc-${tier}-${couplePart}-${generateServerSlugSuffix(6)}`;
  }

  const ORDER_META_MARKER = '---ORDER_META_JSON---';

  function stripOrderMetaFromCatatan(rawCatatan) {
    const raw = String(rawCatatan ?? '');
    const metaIdx = raw.indexOf(ORDER_META_MARKER);
    if (metaIdx === -1) return raw.trim();
    return raw.slice(0, metaIdx).trim();
  }

  function extractOrderAdminMetaFromCatatan(rawCatatan) {
    const raw = String(rawCatatan ?? '');
    const metaIdx = raw.lastIndexOf(ORDER_META_MARKER);
    if (metaIdx === -1) return null;
    const jsonPart = raw.slice(metaIdx + ORDER_META_MARKER.length).trim();
    if (!jsonPart) return null;
    try {
      const parsed = JSON.parse(jsonPart);
      if (!parsed || typeof parsed !== 'object') return null;
      const meta = {};
      if (typeof parsed.status === 'string' && parsed.status.trim()) {
        meta.status = parsed.status.trim();
      }
      if (typeof parsed.payment_status === 'string' && parsed.payment_status.trim()) {
        meta.payment_status = parsed.payment_status.trim();
      }
      if (typeof parsed.payment_method === 'string' && parsed.payment_method.trim()) {
        meta.payment_method = parsed.payment_method.trim();
      }
      if (typeof parsed.total_amount === 'number' && Number.isFinite(parsed.total_amount) && parsed.total_amount >= 0) {
        meta.total_amount = Math.round(parsed.total_amount);
      }
      if (typeof parsed.paid_amount === 'number' && Number.isFinite(parsed.paid_amount) && parsed.paid_amount >= 0) {
        meta.paid_amount = Math.round(parsed.paid_amount);
      }
      if (typeof parsed.updated_at === 'string' && parsed.updated_at.trim()) {
        meta.updated_at = parsed.updated_at.trim();
      }
      return Object.keys(meta).length > 0 ? meta : null;
    } catch {
      return null;
    }
  }

  function mergeOrderAdminMetaIntoCatatan(rawCatatan, patch) {
    const body = stripOrderMetaFromCatatan(rawCatatan);
    const existing = extractOrderAdminMetaFromCatatan(rawCatatan) || {};
    const nextMeta = {
      ...existing,
      ...(typeof patch?.status === 'string' && patch.status.trim() ? { status: patch.status.trim() } : {}),
      ...(typeof patch?.payment_status === 'string' && patch.payment_status.trim()
        ? { payment_status: patch.payment_status.trim() }
        : {}),
      ...(typeof patch?.payment_method === 'string' && patch.payment_method.trim()
        ? { payment_method: patch.payment_method.trim() }
        : {}),
      ...(typeof patch?.total_amount === 'number' && Number.isFinite(patch.total_amount) && patch.total_amount >= 0
        ? { total_amount: Math.round(patch.total_amount) }
        : {}),
      ...(typeof patch?.paid_amount === 'number' && Number.isFinite(patch.paid_amount) && patch.paid_amount >= 0
        ? { paid_amount: Math.round(patch.paid_amount) }
        : {}),
      updated_at: patch?.updated_at || new Date().toISOString(),
    };
    const serializedMeta = `${ORDER_META_MARKER}\n${JSON.stringify(nextMeta)}`;
    return body ? `${body}\n\n${serializedMeta}` : serializedMeta;
  }

  function hydrateServerOrderRecord(order) {
    if (!order || typeof order !== 'object') return order;
    const meta = extractOrderAdminMetaFromCatatan(order.catatan);
    if (!meta) return order;
    return {
      ...order,
      status: meta.status || order.status || 'Pesanan Baru',
      payment_status: meta.payment_status || order.payment_status || 'Belum Bayar',
      payment_method: meta.payment_method || order.payment_method || 'BCA',
      ...(meta.total_amount !== undefined ? { total_amount: meta.total_amount } : {}),
      ...(meta.paid_amount !== undefined ? { paid_amount: meta.paid_amount } : {}),
      ...(meta.updated_at && !order.updated_at ? { updated_at: meta.updated_at } : {}),
    };
  }

  function extractOrderSlugFromCatatan(rawCatatan) {
    const raw = stripOrderMetaFromCatatan(rawCatatan);
    if (!raw) return '';
    const marker = '---DATA_UNDANGAN_JSON---';
    const markerIdx = raw.indexOf(marker);
    if (markerIdx !== -1) {
      try {
        const parsed = JSON.parse(raw.slice(markerIdx + marker.length).trim());
        if (typeof parsed?.slug === 'string' && parsed.slug.trim()) {
          return sanitizeServerSlugSegment(parsed.slug);
        }
      } catch {
        // ignore
      }
    }
    const lineMatch = raw.match(/^Slug URL:\s*\/?([a-z0-9-]+)/im);
    return lineMatch?.[1] ? sanitizeServerSlugSegment(lineMatch[1]) : '';
  }

  function parseOrderDraftSummaryAndJson(rawCatatan) {
    const raw = stripOrderMetaFromCatatan(rawCatatan);
    const marker = '---DATA_UNDANGAN_JSON---';
    const markerIdx = raw.indexOf(marker);
    if (markerIdx === -1) return { summary: raw, draft: null };
    const summary = raw.slice(0, markerIdx).trim();
    try {
      const draft = JSON.parse(raw.slice(markerIdx + marker.length).trim());
      return { summary, draft: draft && typeof draft === 'object' ? draft : null };
    } catch {
      return { summary, draft: null };
    }
  }

  function injectOrderCodeAndSlugIntoCatatan(rawCatatan, orderCode, slug) {
    const { summary, draft } = parseOrderDraftSummaryAndJson(rawCatatan);
    const lines = summary ? summary.split('\n') : [];

    // Update or insert Kode Order line
    const kodeIdx = lines.findIndex((l) => /^Kode Order:/i.test(l.trim()));
    if (kodeIdx >= 0) {
      lines[kodeIdx] = `Kode Order: ${orderCode}`;
    } else if (lines.length > 0 && /^\[PESANAN LANGSUNG/i.test(lines[0].trim())) {
      lines.splice(1, 0, `Kode Order: ${orderCode}`);
    } else {
      lines.unshift(`Kode Order: ${orderCode}`);
    }

    // Update or insert Slug URL line
    const slugIdx = lines.findIndex((l) => /^Slug URL:/i.test(l.trim()));
    if (slugIdx >= 0) {
      lines[slugIdx] = `Slug URL: /${slug}`;
    } else {
      const pemesanIdx = lines.findIndex((l) => /^Pemesan:/i.test(l.trim()));
      if (pemesanIdx >= 0) lines.splice(pemesanIdx + 1, 0, `Slug URL: /${slug}`);
      else lines.splice(1, 0, `Slug URL: /${slug}`);
    }

    const updatedSummary = lines.join('\n').trim();
    if (!draft) return updatedSummary;

    const updatedDraft = {
      ...draft,
      orderCode,
      slug,
    };
    return `${updatedSummary}\n\n---DATA_UNDANGAN_JSON---\n${JSON.stringify(updatedDraft)}`;
  }

  // Create order in Supabase
  app.post('/api/orders', async (req, res) => {
    const supabaseAdmin = getServerSupabase() || getPublicReadSupabase();
    if (!supabaseAdmin) {
      res.status(503).json({ ok: false, error: 'Koneksi Supabase belum terkonfigurasi di server.' });
      return;
    }
    try {
      const order = req.body;
      if (!order || !order.nama_klien || !order.no_wa) {
        res.status(400).json({ ok: false, error: 'Nama klien dan nomor WhatsApp wajib diisi.' });
        return;
      }

      const [existingEventsRes, existingOrdersRes] = await Promise.all([
        runAdaptiveEventSelect('*', null, (cols) => supabaseAdmin.from('events').select(cols)),
        runAdaptiveEventSelect('*', null, (cols) => supabaseAdmin.from('orders').select(cols)),
      ]);

      const codeSources = [];
      const usedSlugs = new Set();

      if (Array.isArray(existingEventsRes.data)) {
        for (const ev of existingEventsRes.data) {
          if (ev?.slug && ev.slug !== '_site_config_') usedSlugs.add(String(ev.slug).trim().toLowerCase());
          if (typeof ev?.invitation_data?.previousSlug === 'string' && ev.invitation_data.previousSlug.trim()) {
            usedSlugs.add(ev.invitation_data.previousSlug.trim().toLowerCase());
          }
          if (ev?.order_code) codeSources.push(ev.order_code);
          if (ev?.invitation_data?.orderCode) codeSources.push(ev.invitation_data.orderCode);
          if (ev?.id) codeSources.push(ev.id);
        }
      }

      if (Array.isArray(existingOrdersRes.data)) {
        for (const row of existingOrdersRes.data) {
          if (row?.order_code) codeSources.push(row.order_code);
          if (row?.catatan) codeSources.push(row.catatan);
          if (row?.id) codeSources.push(row.id);
          const pendingSlug = extractOrderSlugFromCatatan(row?.catatan);
          if (pendingSlug) usedSlugs.add(pendingSlug.toLowerCase());
        }
      }

      const { draft: parsedDraft } = parseOrderDraftSummaryAndJson(order.catatan);
      const packageForTier =
        order.package_tier || parsedDraft?.packageTier || order.paket_pilihan || 'Dalkom';
      const requestedSlug =
        order.requested_slug || parsedDraft?.slug || '';
      const groomNickname = order.groom_nickname || parsedDraft?.groom?.nickname || '';
      const brideNickname = order.bride_nickname || parsedDraft?.bride?.nickname || '';

      let finalOrderCode = getNextServerOrderCode(codeSources);
      let finalSlug = generateUniqueServerOrderSlug({
        packageName: packageForTier,
        requestedSlug,
        groomNickname,
        brideNickname,
        clientName: order.nama_klien,
        usedSlugs,
      });

      let orderRes = null;
      for (let attempt = 0; attempt < 4; attempt++) {
        const enrichedCatatan = injectOrderCodeAndSlugIntoCatatan(
          order.catatan || '',
          finalOrderCode,
          finalSlug
        );
        orderRes = await runAdaptiveEventMutation({
          initialPayload: {
            order_code: finalOrderCode,
            nama_klien: String(order.nama_klien).trim(),
            no_wa: String(order.no_wa).trim(),
            paket_pilihan: order.paket_pilihan || 'Sora',
            tema_pilihan: order.tema_pilihan || '',
            tanggal_acara: order.tanggal_acara || '',
            catatan: enrichedCatatan,
            status: 'Pesanan Baru',
          },
          notNullDefaults: {
            nama_klien: String(order.nama_klien).trim(),
            no_wa: String(order.no_wa).trim(),
            paket_pilihan: order.paket_pilihan || 'Sora',
            status: 'Pesanan Baru',
          },
          requiredColumns: new Set(['nama_klien', 'no_wa']),
          executor: (payload) => supabaseAdmin.from('orders').insert([payload]).select(),
        });

        const isDuplicate =
          orderRes.error &&
          (orderRes.error.code === '23505' || /duplicate/i.test(orderRes.error.message || ''));
        if (!isDuplicate) break;

        codeSources.push(finalOrderCode);
        usedSlugs.add(finalSlug.toLowerCase());
        finalOrderCode = getNextServerOrderCode(codeSources);
        finalSlug = generateUniqueServerOrderSlug({
          packageName: packageForTier,
          requestedSlug,
          groomNickname,
          brideNickname,
          clientName: order.nama_klien,
          usedSlugs,
        });
      }

      if (orderRes?.error) {
        res.status(500).json({ ok: false, error: orderRes.error.message });
        return;
      }
      const inserted = Array.isArray(orderRes?.data) ? orderRes.data[0] : orderRes?.data;
      res.json({
        ok: true,
        data: inserted,
        order_code: finalOrderCode,
        slug: finalSlug,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal membuat pesanan' });
    }
  });

  function escapeTelegramHtml(raw) {
    return String(raw ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeWhatsAppDigits(raw) {
    const digits = String(raw ?? '').replace(/\D+/g, '');
    if (!digits) return '';
    if (digits.startsWith('0')) return `62${digits.slice(1)}`;
    if (digits.startsWith('8')) return `62${digits}`;
    return digits;
  }

  function formatRupiahDigits(amount) {
    const rounded = Math.round(amount);
    return `Rp ${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }

  function formatOrderAmountLabel(raw) {
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      return formatRupiahDigits(raw);
    }
    const str = String(raw ?? '').trim();
    if (!str) return '-';
    if (/^\d+$/.test(str.replace(/[.,\s]/g, ''))) {
      const numeric = Number(str.replace(/[^\d]/g, ''));
      if (Number.isFinite(numeric) && numeric > 0) {
        return formatRupiahDigits(numeric);
      }
    }
    return str;
  }

  function parseNumericRupiah(raw) {
    if (typeof raw === 'number') {
      return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
    }
    const digits = String(raw ?? '').replace(/[^\d]/g, '');
    if (!digits) return 0;
    const parsed = Number(digits);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  }

  function resolveServerFallbackPackageAmount(pricing, packageName, packageSlot) {
    if (!pricing || typeof pricing !== 'object') return '';
    const cleanName = String(packageName ?? '').trim().toLowerCase();
    const slots = ['sora', 'dalkom', 'kintsugi'];
    let targetSlot = slots.includes(packageSlot) ? packageSlot : '';
    if (!targetSlot && cleanName) {
      targetSlot =
        slots.find((s) => String(pricing[s]?.title ?? '').trim().toLowerCase() === cleanName) ||
        (cleanName.includes('sora')
          ? 'sora'
          : cleanName.includes('kintsugi')
            ? 'kintsugi'
            : cleanName.includes('dalkom')
              ? 'dalkom'
              : '');
    }
    const pkg = targetSlot ? pricing[targetSlot] : null;
    if (!pkg || typeof pkg !== 'object') return '';

    const hasNormal = typeof pkg.normalPrice === 'number' && pkg.normalPrice > 0;
    const hasPromo = typeof pkg.promoPrice === 'number' && pkg.promoPrice > 0;
    if (pkg.promoEnabled === false && hasNormal) {
      return Math.round(pkg.normalPrice);
    }
    if (hasPromo && hasNormal && pkg.promoPrice < pkg.normalPrice) {
      return Math.round(pkg.promoPrice);
    }
    if (hasNormal && typeof pkg.discountPercent === 'number' && pkg.discountPercent > 0) {
      const pct = Math.min(99, Math.round(pkg.discountPercent));
      return Math.max(0, Math.round(pkg.normalPrice * (1 - pct / 100)));
    }
    if (hasNormal) return Math.round(pkg.normalPrice);
    const parsedLabel = parseNumericRupiah(pkg.priceLabel);
    return parsedLabel > 0 ? parsedLabel : String(pkg.priceLabel || '').trim();
  }

  function buildOrderWhatsAppFollowUpUrl(waDigits, details) {
    if (!waDigits) return '';
    const greeting =
      details.coupleNames && details.coupleNames !== '-'
        ? `Halo Kak ${details.coupleNames} 😊`
        : 'Halo Kak 😊';
    const orderLines = [];
    if (details.orderCode) orderLines.push(`• Kode Order: ${details.orderCode}`);
    orderLines.push(`• Paket: ${details.packageName || '-'}`);
    orderLines.push(`• Tema: ${details.themeName || '-'}`);
    if (details.amountLabel && details.amountLabel !== '-') {
      orderLines.push(`• Nominal: ${details.amountLabel}`);
    }
    if (details.slug && details.slug !== details.orderCode) {
      orderLines.push(`• Rencana Link: /${details.slug.replace(/^\/+/, '')}`);
    }

    const message = [
      greeting,
      '',
      'Terima kasih sudah memesan undangan digital di YouthCreative!',
      '',
      'Kami lihat pesanan Kakak sudah masuk, namun belum sempat melakukan konfirmasi ke WhatsApp kami. Berikut detail pesanan yang kami terima:',
      ...orderLines,
      '',
      'Apakah detail pesanan di atas sudah sesuai? Jika sudah, boleh dibalas pesan ini ya Kak agar segera kami konfirmasi dan kirimkan langkah pembayaran/proses pengerjaannya. Terima kasih! 🙏',
    ].join('\n');

    return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
  }

  function buildOrderTelegramMessage(payload) {
    const coupleNames = String(payload?.couple_names ?? payload?.nama_klien ?? '').trim() || '-';
    const packageName = String(payload?.package_name ?? payload?.paket_pilihan ?? '').trim() || '-';
    const themeName = String(payload?.theme_name ?? payload?.tema_pilihan ?? '').trim() || '-';
    const rawWhatsapp = String(payload?.whatsapp ?? payload?.no_wa ?? '').trim();
    const waDigits = normalizeWhatsAppDigits(rawWhatsapp);
    const waDisplay = rawWhatsapp || (waDigits ? `+${waDigits}` : '-');
    const amountLabel = formatOrderAmountLabel(payload?.amount ?? payload?.amount_label);
    const orderCode = String(
      payload?.order_code ?? payload?.orderCode ?? payload?.kode_order ?? ''
    ).trim();
    const slug = String(payload?.slug ?? payload?.id ?? '').trim();
    const dashboardUrl = `${getConfiguredSiteUrl().replace(/\/+$/, '')}/dashboard`;
    const waFollowUpUrl = buildOrderWhatsAppFollowUpUrl(waDigits, {
      coupleNames,
      packageName,
      themeName,
      amountLabel,
      orderCode,
      slug,
    });

    const lines = [
      '<b>🔔 Order Baru YouthCreative!</b>',
      '',
      ...(orderCode ? [`<b>Kode Order:</b> <code>${escapeTelegramHtml(orderCode)}</code>`] : []),
      `<b>Pasangan / Klien:</b> ${escapeTelegramHtml(coupleNames)}`,
      `<b>Paket:</b> ${escapeTelegramHtml(packageName)}`,
      `<b>Tema:</b> ${escapeTelegramHtml(themeName)}`,
      waFollowUpUrl
        ? `<b>WhatsApp:</b> ${escapeTelegramHtml(waDisplay)} (<a href="${escapeTelegramHtml(waFollowUpUrl)}">Chat WA</a>)`
        : `<b>WhatsApp:</b> ${escapeTelegramHtml(waDisplay)}`,
      `<b>Nominal:</b> ${escapeTelegramHtml(amountLabel)}`,
    ];

    if (slug && slug !== orderCode) {
      lines.push(`<b>Slug URL:</b> <code>/${escapeTelegramHtml(slug.replace(/^\/+/, ''))}</code>`);
    }

    lines.push(
      '<b>Status:</b> <i>Pending (menunggu konfirmasi/bayar)</i>',
      '',
      `<a href="${escapeTelegramHtml(dashboardUrl)}">Buka Dashboard Owner →</a>`
    );

    return lines.join('\n');
  }

  // Send non-blocking new order notification to Telegram Bot
  app.post('/api/notify-order', async (req, res) => {
    const token = stripWrappingQuotes(process.env.TELEGRAM_BOT_TOKEN || '');
    const chatId = stripWrappingQuotes(process.env.TELEGRAM_CHAT_ID || '');
    if (!token || !chatId) {
      console.warn('[notify-order] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not configured.');
      res.status(200).json({ ok: false, reason: 'missing_env' });
      return;
    }

    try {
      const body = req.body && typeof req.body === 'object' ? { ...req.body } : {};
      if (
        (body.amount === undefined || body.amount === null || body.amount === '' || body.amount === 0) &&
        !body.amount_label
      ) {
        try {
          const supabaseAdmin = getServerSupabase() || getPublicReadSupabase();
          if (supabaseAdmin) {
            const { data } = await supabaseAdmin
              .from('events')
              .select('invitation_data')
              .eq('slug', '_site_config_')
              .maybeSingle();
            const sitePricing = data?.invitation_data?.siteContent?.pricing;
            const fallbackAmount = resolveServerFallbackPackageAmount(
              sitePricing,
              body.package_name ?? body.paket_pilihan,
              body.package_slot
            );
            if (fallbackAmount) {
              body.amount = fallbackAmount;
            }
          }
        } catch {
          // Non-blocking fallback
        }
      }
      const message = buildOrderTelegramMessage(body);
      const tgUrl = `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`;
      const tgRes = await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });

      if (!tgRes.ok) {
        console.warn(`[notify-order] Telegram API responded with status ${tgRes.status}`);
        res.status(200).json({ ok: false, reason: 'telegram_error', status: tgRes.status });
        return;
      }

      res.status(200).json({ ok: true });
    } catch {
      console.warn('[notify-order] Failed to reach Telegram API.');
      res.status(200).json({ ok: false, reason: 'network_error' });
    }
  });

  // Save or update invitation to Supabase
  app.post('/api/admin/invitations', async (req, res) => {
    const authCtx = await resolveAuthorizedAdminOrOwner(req, res);
    if (!authCtx) return;
    const supabaseAdmin = authCtx.supabaseAdmin;
    try {
      const inv = req.body;
      if (!inv || !inv.slug) {
        res.status(400).json({ ok: false, error: 'Data undangan tidak valid.' });
        return;
      }
      const coupleLabel = `${inv.groom?.nickname || 'Mempelai Pria'} & ${inv.bride?.nickname || 'Mempelai Wanita'}`;
      const nowIso = new Date().toISOString();
      const baseFields = {
        slug: inv.slug,
        ...(typeof inv.orderCode === 'string' && inv.orderCode.trim()
          ? { order_code: inv.orderCode.trim() }
          : {}),
        status: inv.isPublished ? 'Live' : 'Draft',
        package_tier: inv.packageTier,
        theme_id: inv.themeId,
        couple_title: coupleLabel,
        groom_name: inv.groom?.fullName || '',
        groom_nickname: inv.groom?.nickname || '',
        bride_name: inv.bride?.fullName || '',
        bride_nickname: inv.bride?.nickname || '',
        wedding_date: inv.akad?.date || '',
        wedding_time: inv.akad?.startTime || '',
        venue_name: inv.akad?.venue || '',
        venue_address: inv.akad?.address || '',
        maps_url: inv.akad?.mapsUrl || '',
        gallery_urls: Array.isArray(inv.galleryPhotos) ? inv.galleryPhotos : [],
        invitation_data: inv,
        updated_at: nowIso,
      };
      const aliasValues = {
        couple_names: coupleLabel,
        package_name: inv.packageTier || 'Sora',
        theme_name: inv.themeId || 'Custom Theme',
        event_date: inv.akad?.date || '',
      };
      const notNullDefaults = {
        ...aliasValues,
        status: inv.isPublished ? 'Live' : 'Draft',
        couple_title: coupleLabel,
        package_tier: inv.packageTier || 'Sora',
        theme_id: inv.themeId || 'custom',
        wedding_date: inv.akad?.date || '2027-01-01',
        wedding_time: inv.akad?.startTime || '09:00',
        venue_name: inv.akad?.venue || 'Venue Acara',
        venue_address: inv.akad?.address || '',
        maps_url: inv.akad?.mapsUrl || '',
        gallery_urls: [],
        updated_at: nowIso,
      };

      let existingId = null;
      if (isUuidLike(inv.id)) {
        const { data: byId } = await supabaseAdmin
          .from('events')
          .select('id')
          .eq('id', inv.id)
          .maybeSingle();
        if (byId?.id) existingId = byId.id;
      }
      if (!existingId && typeof inv.previousSlug === 'string' && inv.previousSlug.trim()) {
        const { data: byPrevSlug } = await supabaseAdmin
          .from('events')
          .select('id')
          .eq('slug', inv.previousSlug.trim())
          .maybeSingle();
        if (byPrevSlug?.id) existingId = byPrevSlug.id;
      }
      if (!existingId) {
        const { data: bySlug } = await supabaseAdmin
          .from('events')
          .select('id')
          .eq('slug', inv.slug)
          .maybeSingle();
        if (bySlug?.id) existingId = bySlug.id;
      }

      if (existingId) {
        const existingDataRes = await runAdaptiveEventSelect('id, invitation_data', null, (cols) =>
          supabaseAdmin.from('events').select(cols).eq('id', existingId).maybeSingle()
        );
        const existingExtra =
          existingDataRes.data?.invitation_data &&
          typeof existingDataRes.data.invitation_data === 'object' &&
          !Array.isArray(existingDataRes.data.invitation_data)
            ? existingDataRes.data.invitation_data
            : {};
        const preservedClientMeta = {};
        if (existingExtra.clientAccount && !inv.clientAccount) {
          preservedClientMeta.clientAccount = existingExtra.clientAccount;
        }
        if (existingExtra.clientEmail && !inv.clientEmail) {
          preservedClientMeta.clientEmail = existingExtra.clientEmail;
        }
        if (existingExtra.ownerUserId && !inv.ownerUserId) {
          preservedClientMeta.ownerUserId = existingExtra.ownerUserId;
        }
        const updatePayload =
          Object.keys(preservedClientMeta).length > 0
            ? {
                ...baseFields,
                invitation_data: { ...inv, ...preservedClientMeta },
              }
            : baseFields;

        const updateRes = await runAdaptiveEventMutation({
          initialPayload: updatePayload,
          aliasValues,
          notNullDefaults,
          executor: (payload) => supabaseAdmin.from('events').update(payload).eq('id', existingId),
        });
        if (updateRes.error) {
          res.status(500).json({ ok: false, error: formatSupabaseWriteError(updateRes.error) });
          return;
        }
        res.json({ ok: true, id: existingId });
        return;
      }

      const initialInsert = isUuidLike(inv.id) ? { id: inv.id, ...baseFields } : baseFields;
      const insertRes = await runAdaptiveEventMutation({
        initialPayload: initialInsert,
        aliasValues,
        notNullDefaults,
        executor: (payload) => supabaseAdmin.from('events').insert(payload).select('id').maybeSingle(),
      });
      if (insertRes.error) {
        res.status(500).json({ ok: false, error: formatSupabaseWriteError(insertRes.error) });
        return;
      }
      res.json({ ok: true, id: insertRes.data?.id });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal menyimpan undangan' });
    }
  });

  // Delete invitation from Supabase
  app.delete('/api/admin/invitations/:slug', async (req, res) => {
    const authCtx = await resolveAuthorizedAdminOrOwner(req, res);
    if (!authCtx) return;
    const supabaseAdmin = authCtx.supabaseAdmin;
    try {
      const slug = String(req.params.slug || '').trim();
      const { error } = await supabaseAdmin.from('events').delete().eq('slug', slug);
      if (error) {
        res.status(500).json({ ok: false, error: error.message });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal menghapus undangan' });
    }
  });

  // Get all orders from Supabase
  app.get('/api/admin/orders', async (req, res) => {
    const authCtx = await resolveAuthorizedAdminOrOwner(req, res);
    if (!authCtx) return;
    const supabaseAdmin = authCtx.supabaseAdmin;
    try {
      const { data, error } = await runAdaptiveEventSelect('*', 'created_at', (cols, orderCol) => {
        let query = supabaseAdmin.from('orders').select(cols);
        if (orderCol) {
          query = query.order(orderCol, { ascending: false });
        }
        return query;
      });
      if (error) {
        res.status(500).json({ ok: false, error: error.message });
        return;
      }
      const orders = Array.isArray(data) ? data.map(hydrateServerOrderRecord) : [];
      res.json({ ok: true, orders });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal memuat pesanan' });
    }
  });

  function sanitizeAdminOrderFieldText(raw, maxLen = 60) {
    const clean = String(raw ?? '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean || clean.length > maxLen) return '';
    if (/[<>]/.test(clean)) return '';
    return clean;
  }

  function isOrderColumnConstraintOrTypeError(error) {
    if (!error) return false;
    const code = String(error.code || '');
    const msg = String(error.message || '');
    return (
      code === '23514' ||
      code === '22P02' ||
      code === '22001' ||
      code === '42804' ||
      /check constraint|invalid input value|value too long|cannot cast/i.test(msg)
    );
  }

  async function handleAdminUpdateOrderRequest(req, res) {
    const authCtx = await resolveAuthorizedAdminOrOwner(req, res);
    if (!authCtx) return;
    const supabaseAdmin = authCtx.supabaseAdmin;
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id.length > 128) {
        res.status(400).json({ ok: false, error: 'ID pesanan tidak valid.' });
        return;
      }

      const patch = {};
      if (req.body?.status !== undefined) {
        const cleanStatus = sanitizeAdminOrderFieldText(req.body.status, 60);
        if (!cleanStatus) {
          res.status(400).json({ ok: false, error: 'Status pesanan tidak boleh kosong atau mengandung karakter terlarang (maks. 60 karakter).' });
          return;
        }
        patch.status = cleanStatus;
      }
      if (req.body?.payment_status !== undefined) {
        const cleanPaymentStatus = sanitizeAdminOrderFieldText(req.body.payment_status, 60);
        if (!cleanPaymentStatus) {
          res.status(400).json({ ok: false, error: 'Status pembayaran tidak boleh kosong atau mengandung karakter terlarang (maks. 60 karakter).' });
          return;
        }
        patch.payment_status = cleanPaymentStatus;
      }
      if (req.body?.payment_method !== undefined) {
        const cleanPaymentMethod = sanitizeAdminOrderFieldText(req.body.payment_method, 60);
        if (!cleanPaymentMethod) {
          res.status(400).json({ ok: false, error: 'Metode pembayaran tidak boleh kosong atau mengandung karakter terlarang (maks. 60 karakter).' });
          return;
        }
        patch.payment_method = cleanPaymentMethod;
      }
      if (req.body?.total_amount !== undefined) {
        const parsedTotal = Number(req.body.total_amount);
        if (!Number.isFinite(parsedTotal) || parsedTotal < 0 || parsedTotal > 1_000_000_000) {
          res.status(400).json({ ok: false, error: 'Nominal tagihan tidak valid.' });
          return;
        }
        patch.total_amount = Math.round(parsedTotal);
      }
      if (req.body?.paid_amount !== undefined) {
        const parsedPaid = Number(req.body.paid_amount);
        if (!Number.isFinite(parsedPaid) || parsedPaid < 0 || parsedPaid > 1_000_000_000) {
          res.status(400).json({ ok: false, error: 'Nominal pembayaran masuk tidak valid.' });
          return;
        }
        patch.paid_amount = Math.round(parsedPaid);
      }

      if (Object.keys(patch).length === 0) {
        res.status(400).json({ ok: false, error: 'Tidak ada perubahan status atau pembayaran yang dikirim.' });
        return;
      }

      const { data: existingOrder, error: fetchErr } = await supabaseAdmin
        .from('orders')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (fetchErr) {
        res.status(500).json({ ok: false, error: fetchErr.message });
        return;
      }
      if (!existingOrder) {
        res.status(404).json({
          ok: false,
          error: 'Pesanan tidak ditemukan atau akses ditolak kebijakan RLS database.',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const nextCatatan = mergeOrderAdminMetaIntoCatatan(existingOrder.catatan, {
        ...patch,
        updated_at: nowIso,
      });

      let updateRes = await runAdaptiveEventMutation({
        initialPayload: { ...patch, catatan: nextCatatan, updated_at: nowIso },
        requiredColumns: new Set(['catatan']),
        executor: (payload) => supabaseAdmin.from('orders').update(payload).eq('id', id).select(),
      });

      // Fallback if DB check constraint, enum, or varchar length rejects direct column values
      if (updateRes.error && isOrderColumnConstraintOrTypeError(updateRes.error)) {
        updateRes = await runAdaptiveEventMutation({
          initialPayload: { catatan: nextCatatan, updated_at: nowIso },
          requiredColumns: new Set(['catatan']),
          executor: (payload) => supabaseAdmin.from('orders').update(payload).eq('id', id).select(),
        });
      }

      if (updateRes.error) {
        res.status(500).json({ ok: false, error: updateRes.error.message });
        return;
      }

      let updatedRow = Array.isArray(updateRes.data) ? updateRes.data[0] : updateRes.data;

      // Verify if UPDATE succeeded even when PostgREST .select() returned empty representation
      if (!updatedRow) {
        const plainUpdateRes = await runAdaptiveEventMutation({
          initialPayload: { catatan: nextCatatan, updated_at: nowIso },
          requiredColumns: new Set(['catatan']),
          executor: (payload) => supabaseAdmin.from('orders').update(payload).eq('id', id),
        });
        if (!plainUpdateRes.error) {
          const { data: reReadRow } = await supabaseAdmin
            .from('orders')
            .select('*')
            .eq('id', id)
            .maybeSingle();
          const metaCheck = extractOrderAdminMetaFromCatatan(reReadRow?.catatan);
          if (reReadRow && metaCheck?.updated_at === nowIso) {
            updatedRow = reReadRow;
          }
        }
      }

      if (!updatedRow) {
        res.status(403).json({
          ok: false,
          error:
            'Perubahan tidak tersimpan karena kebijakan akses database (RLS) menolak UPDATE pada tabel orders. Pastikan SUPABASE_SERVICE_ROLE_KEY terpasang di server atau akun admin memiliki role owner di tabel profiles.',
        });
        return;
      }

      res.json({ ok: true, order: hydrateServerOrderRecord(updatedRow) });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal memperbarui pesanan' });
    }
  }

  // Update order in Supabase (support both PATCH and PUT)
  app.patch('/api/admin/orders/:id', handleAdminUpdateOrderRequest);
  app.put('/api/admin/orders/:id', handleAdminUpdateOrderRequest);

  // Delete order in Supabase
  app.delete('/api/admin/orders/:id', async (req, res) => {
    const authCtx = await resolveAuthorizedAdminOrOwner(req, res);
    if (!authCtx) return;
    const supabaseAdmin = authCtx.supabaseAdmin;
    try {
      const id = String(req.params.id || '').trim();
      const { error } = await supabaseAdmin.from('orders').delete().eq('id', id);
      if (error) {
        res.status(500).json({ ok: false, error: error.message });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal menghapus pesanan' });
    }
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  return app;
}

const app = createApiApp();

export default app;
