import { createClient } from '@supabase/supabase-js';

function stripWrappingQuotes(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/^["']+/, '')
    .replace(/["']+$/, '')
    .trim();
}

function firstNonEmptyEnv(candidates: unknown[]): string {
  for (const raw of candidates) {
    const cleaned = stripWrappingQuotes(raw);
    if (cleaned) return cleaned;
  }
  return '';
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

const viteEnv = typeof import.meta !== 'undefined' ? import.meta.env : undefined;
const nodeEnv = typeof process !== 'undefined' ? process.env : undefined;

const rawSupabaseUrl = firstNonEmptyEnv([
  viteEnv?.NEXT_PUBLIC_SUPABASE_URL,
  nodeEnv?.NEXT_PUBLIC_SUPABASE_URL,
  viteEnv?.VITE_SUPABASE_URL,
  nodeEnv?.VITE_SUPABASE_URL,
]);

const rawSupabaseAnonKey = firstNonEmptyEnv([
  viteEnv?.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  nodeEnv?.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  viteEnv?.VITE_SUPABASE_ANON_KEY,
  nodeEnv?.VITE_SUPABASE_ANON_KEY,
]);

const normalizedUrl = normalizeSupabaseUrl(rawSupabaseUrl);

export const supabaseUrl = isValidHttpUrl(normalizedUrl) ? normalizedUrl : '';
export const supabaseAnonKey = rawSupabaseAnonKey;
export const isProductionBuild = Boolean(
  viteEnv?.PROD || nodeEnv?.NODE_ENV === 'production'
);
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project.supabase.co') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);
export const allowMockFallback = !isProductionBuild && !isSupabaseConfigured;

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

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
