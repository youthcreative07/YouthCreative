import type { AutoScrollSpeed, Invitation, InvitationFeaturesConfig } from '../types';

export const DEFAULT_WISH_STICKERS: string[] = [
  '🤲',
  '❤️',
  '💐',
  '✨',
  '🎉',
  '🕊️',
  '💍',
  '🥂',
];

export type ResolvedInvitationFeatures = Required<InvitationFeaturesConfig>;

export function resolveInvitationFeatures(
  invitation?: Partial<Invitation> | null
): ResolvedInvitationFeatures {
  const f = invitation?.features ?? {};
  const tier = invitation?.packageTier ?? 'Sora';
  const isPremiumTier = tier === 'Dalkom' || tier === 'Kintsugi';
  const hasLiveUrl = Boolean(invitation?.liveStreamUrl?.trim());
  const stickers =
    Array.isArray(f.wishStickers) && f.wishStickers.length > 0
      ? f.wishStickers
      : DEFAULT_WISH_STICKERS;

  return {
    // 1. Navigasi Maps
    showMapsButton: f.showMapsButton ?? true,
    mapsButtonLabel: f.mapsButtonLabel ?? 'Buka Google Maps',
    // 2. Countdown & Save to Calendar
    showCountdown: f.showCountdown ?? true,
    showSaveCalendar: f.showSaveCalendar ?? true,
    calendarButtonLabel: f.calendarButtonLabel ?? 'Simpan ke Google Calendar',
    icsButtonLabel: f.icsButtonLabel ?? 'Unduh File .ics',
    // 3. Musik Latar Custom
    showMusic: f.showMusic ?? true,
    musicLabel: f.musicLabel ?? 'Musik',
    // 4. Tombol Share Cepat
    showShareButton: f.showShareButton ?? true,
    shareButtonLabel: f.shareButtonLabel ?? 'Bagikan Undangan',
    shareMessageTemplate:
      f.shareMessageTemplate ??
      'Dengan penuh kebahagiaan, kami mengundang Anda menghadiri pernikahan {groom} & {bride}. Buka undangan di: {url}',
    // 5. RSVP & Buku Ucapan (Real-time)
    showRsvp: f.showRsvp ?? true,
    rsvpHeading: f.rsvpHeading ?? 'RSVP & Ucapan',
    rsvpSubtitle: f.rsvpSubtitle ?? 'Konfirmasi Kehadiran',
    rsvpButtonLabel: f.rsvpButtonLabel ?? 'Kirim RSVP & Ucapan',
    // 6. Balas Ucapan & Stiker Ucapan
    allowWishReply: f.allowWishReply ?? true,
    allowWishStickers: f.allowWishStickers ?? true,
    replyButtonLabel: f.replyButtonLabel ?? 'Balas',
    wishStickers: stickers,
    // 7. Love Story
    showLoveStory: f.showLoveStory ?? true,
    loveStoryHeading: f.loveStoryHeading ?? 'Love Story & Galeri',
    // 8. Amplop Digital
    showDigitalEnvelope: f.showDigitalEnvelope ?? true,
    envelopeHeading: f.envelopeHeading ?? 'Amplop Digital & Kado',
    envelopeCopyLabel: f.envelopeCopyLabel ?? 'Salin Rekening',
    // 9. Kado Fisik
    showGiftRegistry: f.showGiftRegistry ?? true,
    giftRegistryHeading: f.giftRegistryHeading ?? 'Kirim Kado Fisik',
    giftRegistryNote: f.giftRegistryNote ?? '',
    giftCopyLabel: f.giftCopyLabel ?? 'Salin Alamat',
    // 10. Auto Scroll
    enableAutoScroll: f.enableAutoScroll ?? true,
    autoScrollSpeed: (f.autoScrollSpeed ?? 'sedang') as AutoScrollSpeed,
    autoScrollLabel: f.autoScrollLabel ?? 'Auto Scroll',
    // 11. Revisi Tanpa Batas
    unlimitedRevisions: f.unlimitedRevisions ?? tier === 'Kintsugi',
    revisionsLabel:
      f.revisionsLabel ??
      (tier === 'Kintsugi' ? 'Revisi Tanpa Batas (hingga hari H)' : 'Revisi Maks. 2x (Teks/Jadwal)'),
    revisionsNote:
      f.revisionsNote ?? 'Klien dapat mengajukan revisi teks, jadwal, foto, dan data undangan sesuai ketentuan paket.',
    // 12. Galeri Foto HD (20+ foto)
    showGallery: f.showGallery ?? true,
    galleryHeading: f.galleryHeading ?? 'Galeri Foto HD',
    galleryLimit: Math.max(1, Math.min(50, f.galleryLimit ?? 25)),
    // 13. Panel Admin Mandiri (Self-Service)
    enableClientDashboard: f.enableClientDashboard ?? true,
    // 14. QR Check-in Tamu
    showQrCheckin: f.showQrCheckin ?? (isPremiumTier || hasLiveUrl),
    qrCheckinLabel: f.qrCheckinLabel ?? 'Kartu Akses Tamu',
    qrCheckinNote:
      f.qrCheckinNote ??
      'Tunjukkan kode QR ini di meja registrasi untuk proses check-in yang cepat dan nyaman.',
    // 15. Live Streaming & Video Pre-wedding
    showLiveStream: f.showLiveStream ?? hasLiveUrl,
    liveStreamLabel: f.liveStreamLabel ?? 'Tautan Live Streaming Acara',
    showPreweddingVideo: f.showPreweddingVideo ?? Boolean(f.preweddingVideoUrl?.trim()),
    preweddingVideoLabel: f.preweddingVideoLabel ?? 'Video Pre-wedding',
    preweddingVideoUrl: f.preweddingVideoUrl ?? '',
    accentColor: f.accentColor ?? '',
    fontId: f.fontId ?? '',
  };
}

export function getAutoScrollPxPerSecond(speed: AutoScrollSpeed): number {
  switch (speed) {
    case 'lambat':
      return 34;
    case 'cepat':
      return 108;
    case 'sedang':
    default:
      return 64;
  }
}

export function getVideoEmbedUrl(rawUrl: string): string | null {
  const url = rawUrl.trim();
  if (!url) return null;

  // YouTube watch / share / shorts / embed
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/i
  );
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`;
  }

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  return null;
}

export function buildShareMessage(
  template: string,
  invitation: Invitation,
  url: string
): string {
  return template
    .replaceAll('{groom}', invitation.groom.nickname)
    .replaceAll('{bride}', invitation.bride.nickname)
    .replaceAll('{url}', url);
}
