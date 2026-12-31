import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderSlugCandidate,
  buildShortCoupleSlugSegment,
  escapePostgresLikePattern,
  extractOrderDisplayCode,
  extractSlugFromOrderCatatan,
  formatInternalOrderCode,
  generateRandomSlugSuffix,
  generateUniqueOrderSlug,
  getNextInternalOrderCode,
  parseInternalOrderCode,
} from './orderCodes';
import {
  deriveOrderStatusFromPaymentStatus,
  extractOrderAdminMetaFromCatatan,
  hydrateOrderRecord,
  mergeOrderAdminMetaIntoCatatan,
  stripOrderMetaFromCatatan,
} from './orderMeta';

test('formatInternalOrderCode pads to 4 digits and does not cap at 999', () => {
  assert.equal(formatInternalOrderCode(2026, 1), 'YC-2026-0001');
  assert.equal(formatInternalOrderCode(2026, 999), 'YC-2026-0999');
  assert.equal(formatInternalOrderCode(2026, 1000), 'YC-2026-1000');
  assert.equal(formatInternalOrderCode(2026, 12345), 'YC-2026-12345');
});

test('getNextInternalOrderCode increments across year records without 999 limit', () => {
  const nextFirst = getNextInternalOrderCode([], 2026);
  assert.equal(nextFirst, 'YC-2026-0001');

  const nextAfter999 = getNextInternalOrderCode(
    ['YC-2025-1500', 'YC-2026-0001', 'Kode Order: YC-2026-0999', 'YC-2026-0450'],
    2026
  );
  assert.equal(nextAfter999, 'YC-2026-1000');

  const nextAfter1005 = getNextInternalOrderCode(['YC-2026-1005', 'YC-2026-0999'], 2026);
  assert.equal(nextAfter1005, 'YC-2026-1006');
});

test('parseInternalOrderCode & extractOrderDisplayCode support order_code, catatan, and legacy fallback', () => {
  assert.deepEqual(parseInternalOrderCode('Kode Order: YC-2026-1042'), {
    year: 2026,
    seq: 1042,
    code: 'YC-2026-1042',
  });
  assert.equal(
    extractOrderDisplayCode({
      id: 'uuid-123',
      order_code: null,
      catatan: '[PESANAN LANGSUNG]\nKode Order: YC-2026-0007\nPemesan: Budi',
    }),
    'YC-2026-0007'
  );
  assert.equal(
    extractOrderDisplayCode({
      id: 'uuid-123',
      order_code: 'YC-2026-0012',
      catatan: 'Kode Order: YC-2026-0007',
    }),
    'YC-2026-0012'
  );
});

test('slug utilities generate url-safe yc-{tier}-{couple}-{random4to6} format', () => {
  const suffix = generateRandomSlugSuffix(5);
  assert.match(suffix, /^[a-z0-9]{5}$/);

  const seg = buildShortCoupleSlugSegment({
    requestedSlug: 'Rian & Sinta!!',
    groomNickname: 'Rian',
    brideNickname: 'Sinta',
  });
  assert.equal(seg, 'rian-sinta');

  const candidate = buildOrderSlugCandidate({
    packageName: 'Kintsugi',
    groomNickname: 'Rian',
    brideNickname: 'Sinta',
    suffix: 'a7k2m',
  });
  assert.equal(candidate, 'yc-kintsugi-rian-sinta-a7k2m');

  const strippedPrefix = buildShortCoupleSlugSegment({
    requestedSlug: 'yc-sora-rian-sinta-ab12c',
  });
  assert.equal(strippedPrefix, 'rian-sinta');
});

test('generateUniqueOrderSlug avoids collisions against existing usedSlugs', () => {
  const used = new Set(['yc-dalkom-dimas-nadia-abcde', 'dimas-nadia']);
  const generated = generateUniqueOrderSlug({
    packageName: 'Dalkom',
    requestedSlug: 'dimas-nadia',
    groomNickname: 'Dimas',
    brideNickname: 'Nadia',
    usedSlugs: used,
  });
  assert.match(generated, /^yc-dalkom-dimas-nadia-[a-z0-9]{5,6}$/);
  assert.equal(used.has(generated), false);
});

test('extractSlugFromOrderCatatan and escapePostgresLikePattern work safely', () => {
  const catatan =
    'Kode Order: YC-2026-0002\nSlug URL: /yc-sora-andi-bella-9x2k1\n\n---DATA_UNDANGAN_JSON---\n{"slug":"yc-sora-andi-bella-9x2k1","groom":{},"bride":{}}';
  assert.equal(extractSlugFromOrderCatatan(catatan), 'yc-sora-andi-bella-9x2k1');
  assert.equal(escapePostgresLikePattern('dimas_nadia%test'), 'dimas\\_nadia\\%test');
});

test('order metadata merges cleanly into catatan without breaking display or draft parsing', () => {
  const baseCatatan =
    'Kode Order: YC-2026-0009\nSlug URL: /yc-dalkom-bima-putri-1a2b3\n\n---DATA_UNDANGAN_JSON---\n{"slug":"yc-dalkom-bima-putri-1a2b3","groom":{"nickname":"Bima"},"bride":{"nickname":"Putri"}}';
  const withStatus = mergeOrderAdminMetaIntoCatatan(baseCatatan, {
    status: 'Diproses',
    payment_status: 'DP',
    payment_method: 'QRIS',
    updated_at: '2026-12-30T10:00:00.000Z',
  });
  const withMethodOnly = mergeOrderAdminMetaIntoCatatan(withStatus, {
    payment_status: 'Lunas',
    payment_method: 'Mandiri',
    updated_at: '2026-12-30T10:05:00.000Z',
  });

  assert.equal(extractSlugFromOrderCatatan(withMethodOnly), 'yc-dalkom-bima-putri-1a2b3');
  assert.equal(stripOrderMetaFromCatatan(withMethodOnly), baseCatatan);
  const extractedMeta = extractOrderAdminMetaFromCatatan(withMethodOnly);
  assert.equal(extractedMeta?.status, 'Diproses');
  assert.equal(extractedMeta?.payment_status, 'Lunas');
  assert.equal(extractedMeta?.payment_method, 'Mandiri');

  const hydrated = hydrateOrderRecord({
    id: 'ord-1',
    status: 'Pesanan Baru',
    payment_status: undefined,
    payment_method: undefined,
    catatan: withMethodOnly,
  });
  assert.equal(hydrated.status, 'Diproses');
  assert.equal(hydrated.payment_status, 'Lunas');
  assert.equal(hydrated.payment_method, 'Mandiri');
});

test('order metadata persists custom status, payment fields, and nominal amounts cleanly', () => {
  const customCatatan = mergeOrderAdminMetaIntoCatatan('Catatan awal klien', {
    status: 'Revisi Foto Klien',
    payment_status: 'DP 50%',
    payment_method: 'Transfer SeaBank',
    total_amount: 349000,
    paid_amount: 175000,
    updated_at: '2026-12-30T11:00:00.000Z',
  });

  const hydrated = hydrateOrderRecord({
    id: 'ord-custom',
    status: 'Pesanan Baru',
    payment_status: 'Belum Bayar',
    payment_method: 'BCA',
    total_amount: 0,
    paid_amount: 0,
    catatan: customCatatan,
  });

  assert.equal(hydrated.status, 'Revisi Foto Klien');
  assert.equal(hydrated.payment_status, 'DP 50%');
  assert.equal(hydrated.payment_method, 'Transfer SeaBank');
  assert.equal(hydrated.total_amount, 349000);
  assert.equal(hydrated.paid_amount, 175000);
  assert.equal(stripOrderMetaFromCatatan(customCatatan), 'Catatan awal klien');
});

test('deriveOrderStatusFromPaymentStatus automatically maps preset and custom payment statuses', () => {
  assert.equal(deriveOrderStatusFromPaymentStatus('Belum Bayar'), 'Menunggu DP');
  assert.equal(deriveOrderStatusFromPaymentStatus('Menunggu Verifikasi'), 'Menunggu DP');
  assert.equal(deriveOrderStatusFromPaymentStatus('DP'), 'Diproses');
  assert.equal(deriveOrderStatusFromPaymentStatus('Lunas'), 'Selesai');

  assert.equal(deriveOrderStatusFromPaymentStatus('DP 50%'), 'Diproses');
  assert.equal(deriveOrderStatusFromPaymentStatus('Cicilan Termin 1'), 'Diproses');
  assert.equal(deriveOrderStatusFromPaymentStatus('Belum Lunas'), 'Menunggu DP');
  assert.equal(deriveOrderStatusFromPaymentStatus('Lunas Transfer BCA'), 'Selesai');
  assert.equal(deriveOrderStatusFromPaymentStatus('Refund / Dibatalkan'), 'Dibatalkan');
  assert.equal(deriveOrderStatusFromPaymentStatus('Status Khusus Lain'), undefined);
});
