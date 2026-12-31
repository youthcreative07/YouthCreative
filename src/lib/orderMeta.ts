export const ORDER_META_MARKER = '---ORDER_META_JSON---';

export interface OrderAdminMeta {
  status?: string;
  payment_status?: string;
  payment_method?: string;
  total_amount?: number;
  paid_amount?: number;
  updated_at?: string;
}

export function stripOrderMetaFromCatatan(rawCatatan?: string | null): string {
  const raw = String(rawCatatan ?? '');
  const metaIdx = raw.indexOf(ORDER_META_MARKER);
  if (metaIdx === -1) return raw.trim();
  return raw.slice(0, metaIdx).trim();
}

export function extractOrderAdminMetaFromCatatan(rawCatatan?: string | null): OrderAdminMeta | null {
  const raw = String(rawCatatan ?? '');
  const metaIdx = raw.lastIndexOf(ORDER_META_MARKER);
  if (metaIdx === -1) return null;
  const jsonPart = raw.slice(metaIdx + ORDER_META_MARKER.length).trim();
  if (!jsonPart) return null;
  try {
    const parsed = JSON.parse(jsonPart) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    const meta: OrderAdminMeta = {};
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

export function mergeOrderAdminMetaIntoCatatan(
  rawCatatan: string | null | undefined,
  patch: Partial<OrderAdminMeta>
): string {
  const body = stripOrderMetaFromCatatan(rawCatatan);
  const existing = extractOrderAdminMetaFromCatatan(rawCatatan) || {};
  const nextMeta: OrderAdminMeta = {
    ...existing,
    ...(typeof patch.status === 'string' && patch.status.trim() ? { status: patch.status.trim() } : {}),
    ...(typeof patch.payment_status === 'string' && patch.payment_status.trim()
      ? { payment_status: patch.payment_status.trim() }
      : {}),
    ...(typeof patch.payment_method === 'string' && patch.payment_method.trim()
      ? { payment_method: patch.payment_method.trim() }
      : {}),
    ...(typeof patch.total_amount === 'number' && Number.isFinite(patch.total_amount) && patch.total_amount >= 0
      ? { total_amount: Math.round(patch.total_amount) }
      : {}),
    ...(typeof patch.paid_amount === 'number' && Number.isFinite(patch.paid_amount) && patch.paid_amount >= 0
      ? { paid_amount: Math.round(patch.paid_amount) }
      : {}),
    updated_at: patch.updated_at || new Date().toISOString(),
  };
  const serializedMeta = `${ORDER_META_MARKER}\n${JSON.stringify(nextMeta)}`;
  return body ? `${body}\n\n${serializedMeta}` : serializedMeta;
}

export function hydrateOrderRecord<
  T extends {
    status?: string | null;
    payment_status?: string | null;
    payment_method?: string | null;
    total_amount?: number | null;
    paid_amount?: number | null;
    catatan?: string | null;
    updated_at?: string | null;
  },
>(order: T): T {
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

export function deriveOrderStatusFromPaymentStatus(
  paymentStatus?: string | null
): string | undefined {
  const clean = String(paymentStatus ?? '').trim().toLowerCase();
  if (!clean) return undefined;

  if (clean === 'belum bayar' || clean === 'menunggu verifikasi') {
    return 'Menunggu DP';
  }
  if (clean === 'dp') {
    return 'Diproses';
  }
  if (clean === 'lunas') {
    return 'Selesai';
  }

  if (/(batal|cancel|refund|gagal|tolak|ditolak)/.test(clean)) {
    return 'Dibatalkan';
  }
  if (/(belum|unpaid|pending|menunggu|tagih)/.test(clean)) {
    return 'Menunggu DP';
  }
  if (/(lunas|paid|settled|full|done|selesai)/.test(clean)) {
    return 'Selesai';
  }
  if (/(dp|cicil|termin|uang muka|terkonfirmasi|gratis|free|endorse)/.test(clean)) {
    return 'Diproses';
  }
  if (/verifikasi/.test(clean)) {
    return 'Menunggu DP';
  }

  return undefined;
}
