import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGuestQrPayload,
  findMatchingGuestForQr,
  parseGuestQrPayload,
} from './qrCheckin';
import type { MockClientGuest } from '../data/mockData';

const SAMPLE_GUESTS: MockClientGuest[] = [
  {
    id: 'g-101',
    name: 'Bapak Budi Santoso',
    group: 'VIP',
    status: 'Hadir',
    guestCount: 2,
    checkedIn: false,
    updatedAt: 'Baru saja',
  },
  {
    id: 'g-102',
    name: 'Citra Lestari',
    group: 'Teman',
    status: 'Hadir',
    guestCount: 1,
    checkedIn: true,
    checkedInAt: '10:15 WIB',
    updatedAt: 'Baru saja',
  },
];

test('buildGuestQrPayload and parseGuestQrPayload round-trip canonical v1 payload', () => {
  const payload = buildGuestQrPayload('yc-kintsugi-bima-citra-8421', 'Bapak Budi & Keluarga');
  const parsed = parseGuestQrPayload(payload);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.source, 'yc-v1');
  assert.equal(parsed.slug, 'yc-kintsugi-bima-citra-8421');
  assert.equal(parsed.guestName, 'Bapak Budi & Keluarga');
  assert.equal(parsed.guestId, undefined);
});

test('buildGuestQrPayload preserves optional guestId when provided', () => {
  const payload = buildGuestQrPayload('bima-citra', 'Citra Lestari', 'g-102');
  const parsed = parseGuestQrPayload(payload);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.source, 'yc-v1');
  assert.equal(parsed.slug, 'bima-citra');
  assert.equal(parsed.guestName, 'Citra Lestari');
  assert.equal(parsed.guestId, 'g-102');
});

test('parseGuestQrPayload extracts slug and guest name from invitation URL with ?to=', () => {
  const parsed = parseGuestQrPayload(
    'https://youthcreative.my.id/bima-citra?to=Bapak+Budi+Santoso'
  );
  assert.equal(parsed.valid, true);
  assert.equal(parsed.source, 'url');
  assert.equal(parsed.slug, 'bima-citra');
  assert.equal(parsed.guestName, 'Bapak Budi Santoso');
});

test('parseGuestQrPayload supports legacy slug:guestName format and plain text fallback', () => {
  const legacy = parseGuestQrPayload('bima-citra:Bapak Budi Santoso');
  assert.equal(legacy.valid, true);
  assert.equal(legacy.source, 'legacy');
  assert.equal(legacy.slug, 'bima-citra');
  assert.equal(legacy.guestName, 'Bapak Budi Santoso');

  const plain = parseGuestQrPayload('budi santoso');
  assert.equal(plain.valid, true);
  assert.equal(plain.source, 'plain');
  assert.equal(plain.guestName, 'budi santoso');
});

test('findMatchingGuestForQr matches by guestId, exact name, or unique plain search', () => {
  const byId = findMatchingGuestForQr(
    SAMPLE_GUESTS,
    parseGuestQrPayload(buildGuestQrPayload('bima-citra', 'Nama Lama', 'g-102'))
  );
  assert.equal(byId?.id, 'g-102');

  const byExact = findMatchingGuestForQr(
    SAMPLE_GUESTS,
    parseGuestQrPayload(buildGuestQrPayload('bima-citra', '  bapak   budi santoso '))
  );
  assert.equal(byExact?.id, 'g-101');

  const byPlain = findMatchingGuestForQr(SAMPLE_GUESTS, parseGuestQrPayload('citra'));
  assert.equal(byPlain?.id, 'g-102');

  const missing = findMatchingGuestForQr(
    SAMPLE_GUESTS,
    parseGuestQrPayload(buildGuestQrPayload('bima-citra', 'Tamu Baru Walk-in'))
  );
  assert.equal(missing, null);
});
