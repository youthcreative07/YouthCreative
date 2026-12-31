import QRCode from 'qrcode';
import jsQR from 'jsqr';
import type { MockClientGuest } from '../data/mockData';

export const QR_CHECKIN_PREFIX = 'yc-checkin:v1:';

export interface ParsedGuestQr {
  valid: boolean;
  source: 'yc-v1' | 'legacy' | 'url' | 'plain' | 'empty';
  slug?: string;
  guestName?: string;
  guestId?: string;
  raw: string;
}

export function normalizeGuestLookup(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function buildGuestQrPayload(
  slug: string,
  guestName: string,
  guestId?: string
): string {
  const cleanSlug = slug.trim().toLowerCase().slice(0, 80);
  const cleanGuest = (guestName.trim() || 'Tamu Undangan').slice(0, 120);
  if (guestId && guestId.trim()) {
    return `${QR_CHECKIN_PREFIX}${encodeURIComponent(cleanSlug)}:${encodeURIComponent(cleanGuest)}:${encodeURIComponent(guestId.trim().slice(0, 80))}`;
  }
  return `${QR_CHECKIN_PREFIX}${encodeURIComponent(cleanSlug)}:${encodeURIComponent(cleanGuest)}`;
}

function safeDecodeURIComponent(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function parseGuestQrPayload(rawInput: string): ParsedGuestQr {
  const raw = String(rawInput ?? '').trim();
  if (!raw) {
    return { valid: false, source: 'empty', raw: '' };
  }

  // 1. Canonical YouthCreative QR payload: yc-checkin:v1:<slug>:<guestName>[:<guestId>]
  if (raw.toLowerCase().startsWith(QR_CHECKIN_PREFIX)) {
    const rest = raw.slice(QR_CHECKIN_PREFIX.length);
    const parts = rest.split(':');
    const slug = safeDecodeURIComponent(parts[0] || '').trim().toLowerCase();
    const guestName = safeDecodeURIComponent(parts[1] || '').trim();
    const guestId = parts[2] ? safeDecodeURIComponent(parts[2]).trim() : undefined;
    if (slug && guestName) {
      return {
        valid: true,
        source: 'yc-v1',
        slug,
        guestName,
        guestId: guestId || undefined,
        raw,
      };
    }
    return { valid: false, source: 'yc-v1', raw };
  }

  // 2. Invitation URL containing ?to=GuestName
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsedUrl = new URL(raw);
      const segments = parsedUrl.pathname.split('/').filter(Boolean);
      const candidateSlug =
        segments.length >= 1 &&
        !['manage', 'admin', 'dashboard', 'client-admin'].includes(segments[0].toLowerCase())
          ? segments[0].toLowerCase()
          : segments.length >= 2 && segments[0].toLowerCase() === 'manage'
          ? segments[1].toLowerCase()
          : undefined;
      const toParam = (parsedUrl.searchParams.get('to') || '').trim();
      if (candidateSlug && toParam) {
        return {
          valid: true,
          source: 'url',
          slug: candidateSlug,
          guestName: toParam,
          raw,
        };
      }
    } catch {
      // fall through
    }
  }

  // 3. Legacy format: <slug>:<guestName>
  const colonIdx = raw.indexOf(':');
  if (colonIdx > 0 && colonIdx < raw.length - 1 && !raw.includes('://')) {
    const left = raw.slice(0, colonIdx).trim().toLowerCase();
    const right = raw.slice(colonIdx + 1).trim();
    if (/^[a-z0-9][a-z0-9-]{1,78}$/.test(left) && right.length >= 1) {
      return {
        valid: true,
        source: 'legacy',
        slug: left,
        guestName: right,
        raw,
      };
    }
  }

  // 4. Plain text fallback (guest name or guest ID typed manually)
  return {
    valid: true,
    source: 'plain',
    guestName: raw,
    raw,
  };
}

export function findMatchingGuestForQr(
  guests: MockClientGuest[],
  parsed: ParsedGuestQr
): MockClientGuest | null {
  if (!parsed.valid) return null;

  if (parsed.guestId) {
    const byId = guests.find((g) => g.id === parsed.guestId);
    if (byId) return byId;
  }

  const targetName = normalizeGuestLookup(parsed.guestName || '');
  if (!targetName) return null;

  // Match exact guest ID first if someone pasted/typed an ID
  const byExactId = guests.find((g) => g.id.toLowerCase() === targetName);
  if (byExactId) return byExactId;

  // Exact normalized name match
  const byExactName = guests.find((g) => normalizeGuestLookup(g.name) === targetName);
  if (byExactName) return byExactName;

  // Friendly fallback: unique substring match only for plain manual searches
  if (parsed.source === 'plain' && targetName.length >= 3) {
    const partialMatches = guests.filter((g) =>
      normalizeGuestLookup(g.name).includes(targetName)
    );
    if (partialMatches.length === 1) return partialMatches[0];
  }

  return null;
}

export async function generateQrDataUrl(
  payload: string,
  options?: { width?: number; margin?: number; darkColor?: string; lightColor?: string }
): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: options?.width ?? 256,
    margin: options?.margin ?? 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: options?.darkColor ?? '#0F1B3D',
      light: options?.lightColor ?? '#FFFFFF',
    },
  });
}

function decodeCanvasImageData(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): string | null {
  const imageData = ctx.getImageData(0, 0, width, height);
  const result = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return result?.data?.trim() || null;
}

export async function decodeQrFromImageFile(file: File): Promise<string | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca file gambar QR.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    // Try natural size (capped) and a compact pass for high-res screenshots
    const maxDim = Math.max(img.naturalWidth, img.naturalHeight);
    const scales = maxDim > 1400 ? [1200 / maxDim, 700 / maxDim] : [1, 0.75];

    for (const scale of scales) {
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const found = decodeCanvasImageData(ctx, w, h);
      if (found) return found;
    }

    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function decodeQrFromVideoFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement
): string | null {
  if (video.readyState < video.HAVE_ENOUGH_DATA || !video.videoWidth || !video.videoHeight) {
    return null;
  }
  const targetWidth = Math.min(720, video.videoWidth);
  const scale = targetWidth / video.videoWidth;
  const targetHeight = Math.max(1, Math.round(video.videoHeight * scale));

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
  return decodeCanvasImageData(ctx, targetWidth, targetHeight);
}

export async function downloadQrTicketPng(params: {
  payload: string;
  guestName: string;
  coupleTitle?: string;
  eventDate?: string;
  venueName?: string;
  slug: string;
}): Promise<void> {
  const qrDataUrl = await generateQrDataUrl(params.payload, {
    width: 480,
    margin: 2,
    darkColor: '#0F1B3D',
    lightColor: '#FFFFFF',
  });

  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal membuat gambar QR ticket.'));
    img.src = qrDataUrl;
  });

  const W = 720;
  const H = 920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Outer soft background
  ctx.fillStyle = '#F1F5FB';
  ctx.fillRect(0, 0, W, H);

  // White ticket card
  const pad = 44;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DCE5F4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, 32);
  ctx.fill();
  ctx.stroke();

  // Top header accent band
  ctx.fillStyle = '#0F1B3D';
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, 130, [32, 32, 0, 0]);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#93B4F5';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('E-TICKET CHECK-IN UNDANGAN', W / 2, pad + 50);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 30px serif';
  ctx.fillText((params.coupleTitle || params.slug).slice(0, 36), W / 2, pad + 95);

  // QR Frame
  const qrSize = 380;
  const qrX = (W - qrSize) / 2;
  const qrY = pad + 175;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#DCE5F4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 24);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // Guest info
  ctx.fillStyle = '#52607D';
  ctx.font = '500 18px sans-serif';
  ctx.fillText('NAMA TAMU UNDANGAN', W / 2, qrY + qrSize + 72);

  ctx.fillStyle = '#0F1B3D';
  ctx.font = '700 32px sans-serif';
  ctx.fillText((params.guestName || 'Tamu Undangan').slice(0, 34), W / 2, qrY + qrSize + 118);

  const metaParts = [params.eventDate, params.venueName].filter(Boolean).join(' • ');
  if (metaParts) {
    ctx.fillStyle = '#52607D';
    ctx.font = '400 19px sans-serif';
    ctx.fillText(metaParts.slice(0, 52), W / 2, qrY + qrSize + 160);
  }

  ctx.fillStyle = '#2352C4';
  ctx.font = '500 17px sans-serif';
  ctx.fillText('Tunjukkan QR ini di meja penerima tamu saat kedatangan.', W / 2, H - pad - 44);

  const safeSlug = params.slug.replace(/[^a-z0-9-]+/gi, '-').toLowerCase() || 'undangan';
  const safeGuest = params.guestName.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 32) || 'tamu';
  const link = document.createElement('a');
  link.download = `qr-checkin-${safeSlug}-${safeGuest}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
