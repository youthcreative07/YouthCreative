import { createClient } from '@supabase/supabase-js';

function stripWrappingQuotes(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/^["']+/, '')
    .replace(/["']+$/, '')
    .trim();
}

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = stripWrappingQuotes(raw);
  if (!trimmed) return '';
  return trimmed.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function isPlaceholderSupabaseUrl(value: string): boolean {
  return /your-project\.supabase\.co/i.test(value);
}

function isPlaceholderSupabaseAnonKey(value: string): boolean {
  return /your-supabase-anon-key|your-supabase/i.test(value);
}

function isServiceRoleJwtClient(token: string): boolean {
  const parts = stripWrappingQuotes(token).split('.');
  if (parts.length !== 3) return false;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded)) as { role?: unknown };
    return String(decoded?.role || '').toLowerCase() === 'service_role';
  } catch {
    return false;
  }
}

function firstValidSupabaseUrl(candidates: unknown[]): string {
  for (const raw of candidates) {
    const normalized = normalizeSupabaseUrl(String(raw ?? ''));
    if (normalized && !isPlaceholderSupabaseUrl(normalized) && isValidHttpUrl(normalized)) {
      return normalized;
    }
  }
  return '';
}

function firstValidSupabaseAnonKey(candidates: unknown[]): string {
  for (const raw of candidates) {
    const cleaned = stripWrappingQuotes(raw);
    if (cleaned && !isPlaceholderSupabaseAnonKey(cleaned) && !isServiceRoleJwtClient(cleaned)) {
      return cleaned;
    }
  }
  return '';
}

function deriveSupabaseUrlFromJwtClient(token: string): string {
  const parts = stripWrappingQuotes(token).split('.');
  if (parts.length !== 3) return '';
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded)) as { iss?: unknown; ref?: unknown };
    const iss = String(decoded?.iss || '').toLowerCase();
    const ref = String(decoded?.ref || '').trim();
    if (iss === 'supabase' && /^[a-z0-9]{15,30}$/.test(ref)) {
      return `https://${ref}.supabase.co`;
    }
    return '';
  } catch {
    return '';
  }
}

const viteEnv = typeof import.meta !== 'undefined' ? import.meta.env : undefined;
const nodeEnv = typeof process !== 'undefined' ? process.env : undefined;

const initialSupabaseAnonKey = firstValidSupabaseAnonKey([
  viteEnv?.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  nodeEnv?.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  viteEnv?.VITE_SUPABASE_ANON_KEY,
  nodeEnv?.VITE_SUPABASE_ANON_KEY,
]);

const initialSupabaseUrl =
  firstValidSupabaseUrl([
    viteEnv?.NEXT_PUBLIC_SUPABASE_URL,
    nodeEnv?.NEXT_PUBLIC_SUPABASE_URL,
    viteEnv?.VITE_SUPABASE_URL,
    nodeEnv?.VITE_SUPABASE_URL,
  ]) || deriveSupabaseUrlFromJwtClient(initialSupabaseAnonKey);

export let supabaseUrl = initialSupabaseUrl;
export let supabaseAnonKey = initialSupabaseAnonKey;
export const isProductionBuild = Boolean(
  viteEnv?.PROD || nodeEnv?.NODE_ENV === 'production'
);
export let isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export let allowMockFallback = !isProductionBuild && !isSupabaseConfigured;

function buildSupabaseClient(url: string, anonKey: string) {
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

export type TypedSupabaseClient = ReturnType<typeof buildSupabaseClient>;

export let supabase: TypedSupabaseClient | null = isSupabaseConfigured
  ? buildSupabaseClient(supabaseUrl, supabaseAnonKey)
  : null;

let runtimeHydrationPromise: Promise<TypedSupabaseClient | null> | null = null;

/**
 * Hydrates public Supabase config (URL + anon key only) from /api/public-config
 * when build-time Vite env vars were missing, stale, or placeholders.
 */
export async function ensureSupabaseClient(): Promise<TypedSupabaseClient | null> {
  if (supabase && isSupabaseConfigured) return supabase;
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;

  if (!runtimeHydrationPromise) {
    runtimeHydrationPromise = (async () => {
      try {
        const res = await fetch('/api/public-config', {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        });
        if (!res.ok) return null;
        const data = (await res.json()) as {
          supabaseUrl?: unknown;
          supabaseAnonKey?: unknown;
        };
        const remoteAnonKey = firstValidSupabaseAnonKey([data?.supabaseAnonKey]);
        const remoteUrl =
          firstValidSupabaseUrl([data?.supabaseUrl]) ||
          deriveSupabaseUrlFromJwtClient(remoteAnonKey);
        if (!remoteUrl || !remoteAnonKey) return null;

        supabaseUrl = remoteUrl;
        supabaseAnonKey = remoteAnonKey;
        isSupabaseConfigured = true;
        allowMockFallback = false;
        supabase = buildSupabaseClient(remoteUrl, remoteAnonKey);
        return supabase;
      } catch {
        return null;
      } finally {
        if (!isSupabaseConfigured) {
          runtimeHydrationPromise = null;
        }
      }
    })();
  }

  return runtimeHydrationPromise;
}

export type OrderPaymentStatus = 'Belum Bayar' | 'DP' | 'Lunas' | 'Menunggu Verifikasi';
export type OrderPaymentMethod =
  | 'QRIS'
  | 'BCA'
  | 'Mandiri'
  | 'GoPay'
  | 'DANA'
  | 'ShopeePay'
  | 'Lainnya'
  | (string & {});

export interface OrderItem {
  id: string;
  nama_klien: string;
  no_wa: string;
  paket_pilihan: string;
  tema_pilihan: string;
  tanggal_acara: string;
  catatan: string;
  status: 'Pesanan Baru' | 'Menunggu DP' | 'Diproses' | 'Selesai';
  created_at: string;
  payment_status?: OrderPaymentStatus;
  payment_method?: OrderPaymentMethod;
  total_amount?: number;
  paid_amount?: number;
}
