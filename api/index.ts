import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { Express, Request, Response } from 'express';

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

interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionRecord {
  jti: string;
  email: string;
  exp: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

// Active server-side session & revocation registries
const activeSessions = new Map<string, SessionRecord>();
const revokedSessions = new Set<string>();
const rateLimitMap = new Map<string, RateLimitEntry>();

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

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? '').trim();
}

function getEnvAdminEmail(): string {
  return (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
}

function readStoredCredential(): StoredAdminCredential | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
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

function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordAgainstHash(password: string, salt: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyStringsTimingSafe(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function isValidEmail(email: string): boolean {
  if (!email) return true;
  if (email.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function createSignedToken(email: string): { token: string; exp: number } {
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

function verifyBearerToken(authHeader: string | undefined): SessionRecord | null {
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
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Partial<SessionRecord>;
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

function checkRateLimit(req: Request): { allowed: boolean; retryAfterSec: number } {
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

function recordFailedAttempt(req: Request): void {
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearRateLimit(req: Request): void {
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  rateLimitMap.delete(key);
}

function writeCredentialAtomic(cred: StoredAdminCredential, allowOverwrite: boolean): void {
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

export function createApiApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Restore original /api/... path when rewritten by Vercel to /api/index?__vercel_path=...
  app.use((req, _res, next) => {
    const rawPath = req.query?.__vercel_path;
    if (typeof rawPath === 'string' && rawPath.length > 0) {
      const cleanSubpath = rawPath.replace(/^\/+/, '');
      if (/^[a-zA-Z0-9/_-]+$/.test(cleanSubpath) && !cleanSubpath.includes('..')) {
        const qIndex = req.url.indexOf('?');
        const params = new URLSearchParams(qIndex >= 0 ? req.url.slice(qIndex + 1) : '');
        params.delete('__vercel_path');
        const qs = params.toString();
        req.url = `/api/${cleanSubpath}${qs ? `?${qs}` : ''}`;
      }
    }
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  // Security headers suitable for standalone & embedded iframe usage
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      runtime: IS_VERCEL ? 'vercel' : 'node',
    });
  });

  // Check admin auth setup state (never exposes credentials or emails unnecessarily)
  app.get('/api/admin/status', (req: Request, res: Response) => {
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
  app.get('/api/admin/session', (req: Request, res: Response) => {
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

  // One-time first-run admin setup/claim route (locks permanently once claimed or env var is set)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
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
    const credential: StoredAdminCredential = {
      email: rawEmail,
      salt,
      hash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      writeCredentialAtomic(credential, false);
    } catch (err: unknown) {
      const code = err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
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
  app.post('/api/admin/login', (req: Request, res: Response) => {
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
      // Configured process.env password ALWAYS overrides any claimed fallback hash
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
  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const session = verifyBearerToken(req.headers.authorization);
    if (session) {
      activeSessions.delete(session.jti);
      revokedSessions.add(session.jti);
    }
    res.json({ ok: true });
  });

  // Authenticated route to rotate claimed password (disabled if overridden by process.env.ADMIN_PASSWORD)
  app.post('/api/admin/change-password', (req: Request, res: Response) => {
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
    const updated: StoredAdminCredential = {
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

    // Revoke active sessions, issue fresh token for current owner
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

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  return app;
}

const app = createApiApp();

export default app;
