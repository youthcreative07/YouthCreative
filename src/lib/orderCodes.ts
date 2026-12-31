import { resolvePackageSlot, type PackageSlotKey } from './packages';

const ORDER_CODE_PATTERN = /\bYC-(\d{4})-(\d{4,})\b/gi;
const SLUG_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export interface ParsedInternalOrderCode {
  year: number;
  seq: number;
  code: string;
}

export function formatInternalOrderCode(year: number, seq: number): string {
  const safeYear = Number.isFinite(year) && year >= 2000 ? Math.floor(year) : new Date().getFullYear();
  const safeSeq = Number.isFinite(seq) && seq >= 1 ? Math.floor(seq) : 1;
  return `YC-${safeYear}-${String(safeSeq).padStart(4, '0')}`;
}

export function parseInternalOrderCode(raw?: string | null): ParsedInternalOrderCode | null {
  const input = String(raw ?? '').trim();
  if (!input) return null;
  const match = /\bYC-(\d{4})-(\d{4,})\b/i.exec(input);
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const seq = Number.parseInt(match[2], 10);
  if (!Number.isFinite(year) || !Number.isFinite(seq) || seq < 1) return null;
  return {
    year,
    seq,
    code: formatInternalOrderCode(year, seq),
  };
}

export function getNextInternalOrderCode(
  sources: Array<string | null | undefined>,
  targetYear = new Date().getFullYear()
): string {
  let maxSeq = 0;
  for (const raw of sources) {
    const text = String(raw ?? '');
    if (!text) continue;
    ORDER_CODE_PATTERN.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = ORDER_CODE_PATTERN.exec(text)) !== null) {
      const year = Number.parseInt(m[1], 10);
      const seq = Number.parseInt(m[2], 10);
      if (year === targetYear && Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return formatInternalOrderCode(targetYear, maxSeq + 1);
}

export function extractOrderDisplayCode(order?: {
  id?: string | null;
  order_code?: string | null;
  catatan?: string | null;
} | null): string {
  if (!order) return '';
  const direct = parseInternalOrderCode(order.order_code);
  if (direct) return direct.code;

  const fromCatatan = parseInternalOrderCode(order.catatan);
  if (fromCatatan) return fromCatatan.code;

  const fromId = parseInternalOrderCode(order.id);
  if (fromId) return fromId.code;

  return '';
}

export function normalizeSlugTier(rawPackage?: string | null): PackageSlotKey {
  return resolvePackageSlot(rawPackage);
}

export function sanitizeSlugSegment(raw?: string | null): string {
  return String(raw ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function buildShortCoupleSlugSegment(params: {
  requestedSlug?: string | null;
  groomNickname?: string | null;
  brideNickname?: string | null;
  fallbackClientName?: string | null;
  maxLength?: number;
}): string {
  const maxLength = Math.max(8, Math.min(36, params.maxLength ?? 28));
  let base = sanitizeSlugSegment(params.requestedSlug);

  // Strip prefix if client/admin already pasted a formatted yc-{tier}-... slug
  const prefixed = base.match(/^yc-(?:sora|dalkom|kintsugi)-(.+)$/);
  if (prefixed && prefixed[1]) {
    base = prefixed[1].replace(/-[a-z0-9]{4,6}$/, '');
  }

  if (!base) {
    const groom = sanitizeSlugSegment(params.groomNickname);
    const bride = sanitizeSlugSegment(params.brideNickname);
    if (groom && bride) {
      base = `${groom}-${bride}`;
    } else {
      base = groom || bride || sanitizeSlugSegment(params.fallbackClientName) || 'undangan';
    }
  }

  if (base.length <= maxLength) return base;
  const sliced = base.slice(0, maxLength).replace(/-+$/g, '');
  return sliced || 'undangan';
}

export function generateRandomSlugSuffix(length = 5): string {
  const safeLen = Math.max(4, Math.min(6, Math.floor(length)));
  if (typeof globalThis.crypto === 'undefined' || typeof globalThis.crypto.getRandomValues !== 'function') {
    throw new Error('Secure random generator is unavailable in this environment.');
  }

  const alphabetLen = SLUG_ALPHABET.length; // 36
  const maxValidByte = Math.floor(256 / alphabetLen) * alphabetLen; // 252 (zero modulo bias)
  let result = '';
  const buf = new Uint8Array(safeLen * 2);

  while (result.length < safeLen) {
    globalThis.crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && result.length < safeLen; i++) {
      const byte = buf[i];
      if (byte < maxValidByte) {
        result += SLUG_ALPHABET[byte % alphabetLen];
      }
    }
  }

  return result;
}

export function buildOrderSlugCandidate(params: {
  packageName?: string | null;
  requestedSlug?: string | null;
  groomNickname?: string | null;
  brideNickname?: string | null;
  fallbackClientName?: string | null;
  suffix?: string;
  suffixLength?: number;
}): string {
  const tier = normalizeSlugTier(params.packageName);
  const couplePart = buildShortCoupleSlugSegment({
    requestedSlug: params.requestedSlug,
    groomNickname: params.groomNickname,
    brideNickname: params.brideNickname,
    fallbackClientName: params.fallbackClientName,
  });
  const suffix =
    params.suffix && /^[a-z0-9]{4,6}$/.test(params.suffix)
      ? params.suffix
      : generateRandomSlugSuffix(params.suffixLength ?? 5);
  return `yc-${tier}-${couplePart}-${suffix}`;
}

export function generateUniqueOrderSlug(params: {
  packageName?: string | null;
  requestedSlug?: string | null;
  groomNickname?: string | null;
  brideNickname?: string | null;
  fallbackClientName?: string | null;
  usedSlugs: Iterable<string>;
  maxAttempts?: number;
}): string {
  const normalizedUsed = new Set<string>();
  for (const s of params.usedSlugs) {
    const clean = String(s ?? '').trim().toLowerCase();
    if (clean) normalizedUsed.add(clean);
  }

  const maxAttempts = Math.max(5, params.maxAttempts ?? 24);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const suffixLength = attempt < 10 ? 5 : 6;
    const candidate = buildOrderSlugCandidate({
      packageName: params.packageName,
      requestedSlug: params.requestedSlug,
      groomNickname: params.groomNickname,
      brideNickname: params.brideNickname,
      fallbackClientName: params.fallbackClientName,
      suffixLength,
    });
    if (!normalizedUsed.has(candidate.toLowerCase())) {
      return candidate;
    }
  }

  // Final deterministic-fallback expansion within URL-safe format (6-char CSPRNG)
  return buildOrderSlugCandidate({
    packageName: params.packageName,
    requestedSlug: params.requestedSlug,
    groomNickname: params.groomNickname,
    brideNickname: params.brideNickname,
    fallbackClientName: params.fallbackClientName,
    suffixLength: 6,
  });
}

export function extractSlugFromOrderCatatan(rawCatatan?: string | null): string {
  const full = String(rawCatatan ?? '');
  const metaIdx = full.indexOf('---ORDER_META_JSON---');
  const raw = (metaIdx === -1 ? full : full.slice(0, metaIdx)).trim();
  if (!raw) return '';

  const marker = '---DATA_UNDANGAN_JSON---';
  const markerIdx = raw.indexOf(marker);
  if (markerIdx !== -1) {
    const jsonPart = raw.slice(markerIdx + marker.length).trim();
    try {
      const parsed = JSON.parse(jsonPart) as { slug?: unknown };
      if (typeof parsed?.slug === 'string' && parsed.slug.trim()) {
        return sanitizeSlugSegment(parsed.slug);
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const summaryMatch = raw.match(/^Slug URL:\s*\/?([a-z0-9-]+)/im);
  if (summaryMatch && summaryMatch[1]) {
    return sanitizeSlugSegment(summaryMatch[1]);
  }
  return '';
}

export function escapePostgresLikePattern(raw: string): string {
  return String(raw ?? '').replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
