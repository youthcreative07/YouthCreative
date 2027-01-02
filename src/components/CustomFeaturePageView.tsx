import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Heart,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  MapPin,
  MessageSquare,
  Music,
  Palette,
  Pause,
  Play,
  QrCode,
  Share2,
  SmilePlus,
  UserCog,
  Video,
} from 'lucide-react';
import {
  getVideoEmbedUrl,
  resolveInvitationFeatures,
} from '../lib/invitationFeatures';
import {
  buildGoogleCalendarUrl,
  copyTextToClipboard,
  downloadIcsCalendar,
  formatIndonesianDate,
} from '../lib/storage';
import { buildGuestQrPayload } from '../lib/qrCheckin';
import type {
  BlockTransform,
  CanvasSectionId,
  CustomFeaturePage,
  Invitation,
  InvitationFeatureWidgetKind,
  ThemeTemplate,
} from '../types';
import {
  AnimatedLayerStack,
  CornerAndRotateHandles,
  getAnimationLayersKey,
  resolveAnimationLayers,
  type CanvasHandleType,
  type SectionBlockMeta,
} from './CanvasElementRenderer';
import { QrCodeImage } from './QrCodeImage';

export const CUSTOM_FEATURE_PAGE_BLOCKS_META: SectionBlockMeta[] = [
  {
    id: 'eyebrow',
    label: 'Label Atas (Eyebrow)',
    kind: 'text',
    textLabel: 'Teks Label Atas',
    supportsText: true,
    supportsSurface: true,
  },
  {
    id: 'heading',
    label: 'Judul Utama Halaman',
    kind: 'text',
    textLabel: 'Teks Judul Utama',
    supportsText: true,
    supportsSurface: true,
  },
  {
    id: 'description',
    label: 'Deskripsi / Catatan',
    kind: 'text',
    textLabel: 'Teks Deskripsi',
    supportsText: true,
    supportsSurface: true,
  },
  {
    id: 'content',
    label: 'Kartu Konten Fitur',
    kind: 'card',
    supportsText: false,
    supportsSurface: true,
  },
];

export interface CustomPagePresetMeta {
  kind: InvitationFeatureWidgetKind;
  eyebrow: string;
  heading: string;
  description: string;
  shortLabel: string;
}

export const CUSTOM_FEATURE_PAGE_PRESETS: Record<InvitationFeatureWidgetKind, CustomPagePresetMeta> = {
  maps: {
    kind: 'maps',
    eyebrow: 'Petunjuk Lokasi',
    heading: 'Navigasi Google Maps',
    description: 'Temukan rute terbaik menuju lokasi akad dan resepsi kami.',
    shortLabel: 'Maps',
  },
  countdown: {
    kind: 'countdown',
    eyebrow: 'Menghitung Hari',
    heading: 'Simpan ke Kalender',
    description: 'Jangan lewatkan momen istimewa kami, tambahkan jadwal ke kalender Anda.',
    shortLabel: 'Countdown',
  },
  music: {
    kind: 'music',
    eyebrow: 'Latar Musik',
    heading: 'Alunan Pengiring',
    description: 'Putar atau jeda musik pengiring selama membaca undangan.',
    shortLabel: 'Musik',
  },
  share: {
    kind: 'share',
    eyebrow: 'Bagikan Momen',
    heading: 'Share Undangan',
    description: 'Bagikan tautan undangan ini kepada keluarga dan kerabat tercinta.',
    shortLabel: 'Share',
  },
  rsvp: {
    kind: 'rsvp',
    eyebrow: 'Konfirmasi',
    heading: 'RSVP & Buku Ucapan',
    description: 'Konfirmasi kehadiran Anda dan kirimkan doa terbaik untuk kami.',
    shortLabel: 'RSVP',
  },
  reply: {
    kind: 'reply',
    eyebrow: 'Interaksi Tamu',
    heading: 'Stiker & Balas Ucapan',
    description: 'Kirim doa hangat lengkap dengan stiker pilihan serta balasan interaktif.',
    shortLabel: 'Stiker',
  },
  story: {
    kind: 'story',
    eyebrow: 'Perjalanan Cinta',
    heading: 'Love Story Kami',
    description: 'Jejak langkah kecil yang membawa kami menuju hari bahagia ini.',
    shortLabel: 'Love Story',
  },
  envelope: {
    kind: 'envelope',
    eyebrow: 'Tanda Kasih',
    heading: 'Amplop Digital',
    description: 'Doa restu Anda adalah karunia terindah. Apabila berkenan berbagi tanda kasih, dapat melalui rekening berikut.',
    shortLabel: 'Amplop',
  },
  gift: {
    kind: 'gift',
    eyebrow: 'Gift Registry',
    heading: 'Kirim Kado Fisik',
    description: 'Untuk pengiriman kado fisik, silakan gunakan alamat lengkap berikut.',
    shortLabel: 'Kado Fisik',
  },
  autoscroll: {
    kind: 'autoscroll',
    eyebrow: 'Navigasi Nyaman',
    heading: 'Fitur Auto Scroll',
    description: 'Aktifkan gulir otomatis agar undangan dapat dinikmati tanpa harus mengusap layar.',
    shortLabel: 'Auto Scroll',
  },
  revisions: {
    kind: 'revisions',
    eyebrow: 'Layanan Ekstra',
    heading: 'Revisi Tanpa Batas',
    description: 'Detail kebijakan revisi teks, jadwal, dan foto untuk undangan ini.',
    shortLabel: 'Revisi',
  },
  gallery: {
    kind: 'gallery',
    eyebrow: 'Dokumentasi',
    heading: 'Galeri Foto HD',
    description: 'Koleksi momen terbaik kami dalam kualitas tajam dan elegan.',
    shortLabel: 'Galeri HD',
  },
  clientAdmin: {
    kind: 'clientAdmin',
    eyebrow: 'Akses Mandiri',
    heading: 'Panel Admin Klien',
    description: 'Mempelai dapat mengelola daftar tamu dan memantau RSVP secara mandiri.',
    shortLabel: 'Self-Service',
  },
  qr: {
    kind: 'qr',
    eyebrow: 'Registrasi Acara',
    heading: 'QR Check-in Tamu',
    description: 'Tunjukkan kode QR ini di meja penerima tamu saat tiba di lokasi acara.',
    shortLabel: 'QR Tamu',
  },
  livestream: {
    kind: 'livestream',
    eyebrow: 'Siaran & Video',
    heading: 'Live Streaming & Pre-wedding',
    description: 'Saksikan siaran langsung acara atau nikmati video pre-wedding kami.',
    shortLabel: 'Live & Video',
  },
  fontColor: {
    kind: 'fontColor',
    eyebrow: 'Identitas Visual',
    heading: 'Gaya Font & Warna',
    description: 'Ringkasan tipografi dan palet warna khas undangan ini.',
    shortLabel: 'Font & Warna',
  },
};

export interface CustomFeaturePageViewProps {
  page: CustomFeaturePage;
  invitation: Invitation | null;
  theme: ThemeTemplate;
  guestName?: string;
  embedded?: boolean;
  interactiveCanvas?: boolean;
  selectedBlockId?: string;
  inlineEditingBlockId?: string;
  inlineInitialText?: string;
  animReplayKey?: number;
  onBlockPointerDown?: (blockId: string, e: React.PointerEvent<HTMLDivElement>) => void;
  onBlockDoubleClick?: (blockId: string, e: React.MouseEvent<HTMLDivElement>) => void;
  onBlockInlineCommit?: (blockId: string, nextText: string) => void;
  onBlockInlineCancel?: () => void;
  onBlockHandlePointerDown?: (
    blockId: string,
    handle: CanvasHandleType,
    e: React.PointerEvent<HTMLDivElement>
  ) => void;
  isPlaying?: boolean;
  isAutoScrolling?: boolean;
  onToggleMusic?: () => void;
  onToggleAutoScroll?: () => void;
  onQuickShare?: () => void;
  onScrollToSection?: (sectionId: CanvasSectionId) => void;
  onOpenLightbox?: (url: string) => void;
}

import { parseTargetDateTime } from './themes/shared';

function getCountdownParts(dateStr?: string, startTime?: string) {
  const target = parseTargetDateTime(dateStr, startTime);
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0 };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
  };
}

const InlineFeatureBlockEditor: React.FC<{
  initialValue: string;
  onCommit: (next: string) => void;
  onCancel: () => void;
}> = ({ initialValue, onCommit, onCancel }) => {
  const [val, setVal] = useState(initialValue);
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useEffect(() => {
    setVal(initialValue);
  }, [initialValue]);
  useEffect(() => {
    if (ref.current) {
      ref.current.focus();
      ref.current.select();
    }
  }, []);
  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="relative z-50 rounded-xl bg-[#0e1318]/92 border-2 border-[#00c4cc] p-2 shadow-2xl text-left"
    >
      <textarea
        ref={ref}
        rows={Math.min(5, Math.max(2, val.split('\n').length))}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onBlur={() => onCommit(val)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          } else if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onCommit(val);
          }
        }}
        className="w-full px-2 py-1.5 rounded-lg bg-[#1a1f27] border border-[#343b48] text-xs text-white focus:outline-none focus:border-[#00c4cc] resize-none"
      />
      <div className="flex items-center justify-between gap-2 pt-1 text-[9.5px] text-[#9ff3f7]">
        <span>Enter simpan · Esc batal</span>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onCommit(val);
          }}
          className="px-2 py-0.5 rounded bg-[#00c4cc] text-[#0e1318] font-bold cursor-pointer"
        >
          Simpan
        </button>
      </div>
    </div>
  );
};

export const CustomFeaturePageView: React.FC<CustomFeaturePageViewProps> = ({
  page,
  invitation,
  theme,
  guestName = 'Tamu Undangan',
  embedded = false,
  interactiveCanvas = false,
  selectedBlockId = '',
  inlineEditingBlockId = '',
  inlineInitialText = '',
  animReplayKey = 0,
  onBlockPointerDown,
  onBlockDoubleClick,
  onBlockInlineCommit,
  onBlockInlineCancel,
  onBlockHandlePointerDown,
  isPlaying = false,
  isAutoScrolling = false,
  onToggleMusic,
  onToggleAutoScroll,
  onQuickShare,
  onScrollToSection,
  onOpenLightbox,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const feat = useMemo(() => resolveInvitationFeatures(invitation), [invitation]);
  const p = theme.palette;
  const bg = page.bgColor ?? p.bg;
  const cardBg = page.cardBg ?? p.surface;
  const textColor = page.textColor ?? p.text;
  const mutedColor = page.mutedColor ?? p.muted;
  const accent = page.accentColor ?? p.accent;
  const borderColor = page.cardBorderColor ?? p.border;
  const radiusStyle: React.CSSProperties =
    page.borderRadius !== undefined ? { borderRadius: `${page.borderRadius}px` } : {};
  const cardStyle: React.CSSProperties = {
    backgroundColor: cardBg,
    borderColor,
    ...radiusStyle,
  };
  const customFontFamily = page.fontFamily?.trim() || undefined;
  const customHeadingSize = page.headingSize ? `${page.headingSize}px` : undefined;
  const padPx = page.padding;
  const noPtr = interactiveCanvas ? 'pointer-events-none' : '';

  const qrPayload = useMemo(
    () => buildGuestQrPayload(invitation?.slug ?? 'demo', guestName),
    [invitation?.slug, guestName]
  );

  const handleCopy = async (id: string, value: string) => {
    if (interactiveCanvas || !value) return;
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    }
  };

  const renderContent = () => {
    switch (page.featureKind) {
      case 'maps': {
        const events = [
          invitation?.akad ?? { label: 'Akad Nikah', venue: 'Pendopo Utama', address: 'Lokasi akad', mapsUrl: '#', date: '', startTime: '08:00', endTime: '10:00' },
          invitation?.resepsi ?? { label: 'Resepsi', venue: 'Ballroom Utama', address: 'Lokasi resepsi', mapsUrl: '#', date: '', startTime: '11:00', endTime: '14:00' },
        ];
        return (
          <div className={`grid gap-3 ${embedded ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
            {events.map((ev, idx) => (
              <div
                key={`${ev.label}-${idx}`}
                className="rounded-2xl border p-4 text-center space-y-2 shadow-sm"
                style={cardStyle}
              >
                <p className="font-display text-xl font-medium">{ev.label}</p>
                <p className="text-xs font-medium">{ev.venue}</p>
                <p className="text-[11px] leading-relaxed" style={{ color: mutedColor }}>{ev.address}</p>
                <a
                  href={ev.mapsUrl || '#'}
                  target={interactiveCanvas ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  onClick={(e) => { if (interactiveCanvas) e.preventDefault(); }}
                  className={`${noPtr} inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium w-full`}
                  style={{ backgroundColor: accent, color: p.accentInk }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {feat.mapsButtonLabel}
                </a>
              </div>
            ))}
          </div>
        );
      }

      case 'countdown': {
        const parts = getCountdownParts(invitation?.akad.date, invitation?.akad.startTime);
        const calUrl = invitation ? buildGoogleCalendarUrl(invitation) : '#';
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 max-w-sm mx-auto">
              {[
                { label: 'Hari', val: parts.days },
                { label: 'Jam', val: parts.hours },
                { label: 'Menit', val: parts.minutes },
              ].map((u) => (
                <div
                  key={u.label}
                  className="rounded-2xl border py-4 px-2 text-center shadow-sm"
                  style={cardStyle}
                >
                  <p className="font-mono-data text-2xl font-bold" style={{ color: accent }}>
                    {String(u.val).padStart(2, '0')}
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color: mutedColor }}>{u.label}</p>
                </div>
              ))}
            </div>
            {invitation?.akad.date && (
              <p className="text-xs font-medium" style={{ color: mutedColor }}>
                {formatIndonesianDate(invitation.akad.date)}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <a
                href={calUrl}
                target={interactiveCanvas ? undefined : '_blank'}
                rel="noopener noreferrer"
                onClick={(e) => { if (interactiveCanvas) e.preventDefault(); }}
                className={`${noPtr} inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium`}
                style={{ backgroundColor: accent, color: p.accentInk }}
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                {feat.calendarButtonLabel}
              </a>
              {invitation && (
                <button
                  type="button"
                  onClick={() => { if (!interactiveCanvas) downloadIcsCalendar(invitation); }}
                  className={`${noPtr} inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border cursor-pointer`}
                  style={{ backgroundColor: cardBg, borderColor, color: textColor }}
                >
                  <Download className="w-3.5 h-3.5" />
                  {feat.icsButtonLabel}
                </button>
              )}
            </div>
          </div>
        );
      }

      case 'music':
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 text-center space-y-3 shadow-sm"
            style={cardStyle}
          >
            <div
              className="w-12 h-12 rounded-full mx-auto flex items-center justify-center"
              style={{ backgroundColor: `${accent}20`, color: accent }}
            >
              <Music className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold">{invitation?.music.title || 'Musik Latar Romantis'}</p>
            <p className="text-[11px]" style={{ color: mutedColor }}>
              {invitation?.music.customUrl?.trim() ? 'Audio Custom Aktif' : `Preset: ${invitation?.music.preset ?? 'romantic-piano'}`}
            </p>
            <button
              type="button"
              onClick={() => { if (!interactiveCanvas) onToggleMusic?.(); }}
              className={`${noPtr} inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer`}
              style={{ backgroundColor: accent, color: p.accentInk }}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Jeda Musik' : feat.musicLabel}
            </button>
          </div>
        );

      case 'share':
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 text-center space-y-3 shadow-sm"
            style={cardStyle}
          >
            <p className="text-xs leading-relaxed" style={{ color: mutedColor }}>
              {feat.shareMessageTemplate
                .replaceAll('{groom}', invitation?.groom.nickname ?? 'Dimas')
                .replaceAll('{bride}', invitation?.bride.nickname ?? 'Nadia')
                .replaceAll('{url}', `/${invitation?.slug ?? 'undangan'}`)}
            </p>
            <button
              type="button"
              onClick={() => { if (!interactiveCanvas) onQuickShare?.(); }}
              className={`${noPtr} inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer`}
              style={{ backgroundColor: accent, color: p.accentInk }}
            >
              <Share2 className="w-3.5 h-3.5" />
              {feat.shareButtonLabel}
            </button>
          </div>
        );

      case 'rsvp':
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 text-center space-y-3 shadow-sm"
            style={cardStyle}
          >
            <MessageSquare className="w-6 h-6 mx-auto" style={{ color: accent }} />
            <p className="text-sm font-semibold">{feat.rsvpHeading}</p>
            <p className="text-xs leading-relaxed" style={{ color: mutedColor }}>
              Klik tombol di bawah untuk langsung menuju formulir konfirmasi kehadiran dan buku ucapan real-time.
            </p>
            <button
              type="button"
              onClick={() => { if (!interactiveCanvas) onScrollToSection?.('rsvp'); }}
              className={`${noPtr} inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold cursor-pointer`}
              style={{ backgroundColor: accent, color: p.accentInk }}
            >
              {feat.rsvpButtonLabel}
            </button>
          </div>
        );

      case 'reply':
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 text-center space-y-3 shadow-sm"
            style={cardStyle}
          >
            <SmilePlus className="w-6 h-6 mx-auto" style={{ color: accent }} />
            <div className="flex flex-wrap justify-center gap-2">
              {feat.wishStickers.map((stk, i) => (
                <span
                  key={`${stk}-${i}`}
                  className="px-2.5 py-1.5 rounded-xl border text-lg"
                  style={{ borderColor, backgroundColor: bg }}
                >
                  {stk}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => { if (!interactiveCanvas) onScrollToSection?.('rsvp'); }}
              className={`${noPtr} inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer`}
              style={{ backgroundColor: accent, color: p.accentInk }}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Kirim Ucapan &amp; Stiker
            </button>
          </div>
        );

      case 'story': {
        const items = invitation?.loveStory.length
          ? invitation.loveStory
          : [{ id: 's1', year: '2022', title: 'Pertama Bertemu', story: 'Pertemuan sederhana yang menjadi awal kisah indah kami.' }];
        return (
          <div className="max-w-md mx-auto space-y-3 text-left">
            {items.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border p-4 grid grid-cols-[54px_1fr] gap-3 items-start shadow-sm"
                style={cardStyle}
              >
                <span className="font-mono-data text-xs font-bold pt-0.5" style={{ color: accent }}>
                  {s.year}
                </span>
                <div className="space-y-1">
                  <p className="font-display text-lg font-medium">{s.title}</p>
                  <p className="text-xs leading-relaxed" style={{ color: mutedColor }}>{s.story}</p>
                </div>
              </div>
            ))}
          </div>
        );
      }

      case 'envelope': {
        const banks = invitation?.bankAccounts.length
          ? invitation.bankAccounts
          : [{ id: 'b1', bankName: 'BCA', accountNumber: '1234 5678 90', accountHolder: 'Nama Mempelai' }];
        return (
          <div className="max-w-md mx-auto space-y-3 text-left">
            {banks.map((b) => {
              const isCopied = copiedId === b.id;
              return (
                <div
                  key={b.id}
                  className="rounded-2xl border p-4 flex items-center justify-between gap-3 shadow-sm"
                  style={cardStyle}
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[11px]" style={{ color: mutedColor }}>{b.bankName}</p>
                    <p className="font-mono-data text-base font-bold truncate">{b.accountNumber}</p>
                    <p className="text-[11px]" style={{ color: mutedColor }}>a.n. {b.accountHolder}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(b.id, b.accountNumber)}
                    className={`${noPtr} inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border shrink-0 cursor-pointer`}
                    style={{
                      backgroundColor: isCopied ? accent : 'transparent',
                      color: isCopied ? p.accentInk : textColor,
                      borderColor: isCopied ? accent : borderColor,
                    }}
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Tersalin' : feat.envelopeCopyLabel}
                  </button>
                </div>
              );
            })}
          </div>
        );
      }

      case 'gift': {
        const addr = invitation?.giftAddress ?? { recipient: 'Nama Penerima', phone: '-', address: 'Alamat pengiriman kado fisik' };
        const isCopied = copiedId === 'custom-gift';
        return (
          <div
            className="max-w-md mx-auto rounded-2xl border p-5 text-left space-y-3 shadow-sm"
            style={cardStyle}
          >
            <div className="flex items-start gap-3">
              <Gift className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accent }} />
              <div className="space-y-1">
                <p className="text-sm font-semibold">{feat.giftRegistryHeading}</p>
                <p className="text-xs" style={{ color: mutedColor }}>
                  {addr.recipient} · {addr.phone}
                </p>
                <p className="text-xs leading-relaxed" style={{ color: mutedColor }}>
                  {addr.address}
                </p>
                {feat.giftRegistryNote && (
                  <p className="text-[11px] italic pt-1" style={{ color: accent }}>
                    {feat.giftRegistryNote}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy('custom-gift', `${addr.recipient} - ${addr.address}`)}
              className={`${noPtr} inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium cursor-pointer`}
              style={{ backgroundColor: accent, color: p.accentInk }}
            >
              {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {isCopied ? 'Alamat Tersalin' : feat.giftCopyLabel}
            </button>
          </div>
        );
      }

      case 'autoscroll':
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 text-center space-y-3 shadow-sm"
            style={cardStyle}
          >
            <p className="text-xs" style={{ color: mutedColor }}>
              Kecepatan saat ini: <strong className="capitalize">{feat.autoScrollSpeed}</strong>
            </p>
            <button
              type="button"
              onClick={() => { if (!interactiveCanvas) onToggleAutoScroll?.(); }}
              className={`${noPtr} inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer`}
              style={{ backgroundColor: accent, color: p.accentInk }}
            >
              {isAutoScrolling ? <Pause className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {isAutoScrolling ? 'Hentikan Auto Scroll' : feat.autoScrollLabel}
            </button>
          </div>
        );

      case 'revisions':
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 text-center space-y-2 shadow-sm"
            style={cardStyle}
          >
            <InfinityIcon className="w-7 h-7 mx-auto" style={{ color: accent }} />
            <p className="text-sm font-semibold">{feat.revisionsLabel}</p>
            <p className="text-xs leading-relaxed" style={{ color: mutedColor }}>{feat.revisionsNote}</p>
          </div>
        );

      case 'gallery': {
        const photos = (invitation?.galleryPhotos ?? []).slice(0, feat.galleryLimit);
        return (
          <div className="space-y-3">
            {photos.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-6 text-center text-xs" style={{ borderColor, color: mutedColor }}>
                <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-60" />
                Belum ada foto galeri. Tambahkan melalui tab Fitur → Galeri Foto HD.
              </div>
            ) : (
              <div className={`grid gap-2.5 ${embedded ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {photos.filter((u) => u?.trim()).map((url, idx) => (
                  <button
                    key={`${idx}-${url.slice(-10)}`}
                    type="button"
                    onClick={() => { if (!interactiveCanvas) onOpenLightbox?.(url); }}
                    className={`${noPtr} aspect-[3/4] rounded-xl overflow-hidden border shadow-sm cursor-pointer`}
                    style={{ borderColor }}
                  >
                    <img src={url.trim()} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'clientAdmin':
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 text-center space-y-2 shadow-sm"
            style={cardStyle}
          >
            <UserCog className="w-6 h-6 mx-auto" style={{ color: accent }} />
            <p className="text-sm font-semibold">
              {feat.enableClientDashboard ? 'Panel Mandiri Aktif' : 'Panel Mandiri Nonaktif'}
            </p>
            <p className="text-xs leading-relaxed" style={{ color: mutedColor }}>
              Mempelai dapat menambah nama tamu, mengirim undangan WhatsApp personal, dan memantau RSVP langsung.
            </p>
          </div>
        );

      case 'qr':
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 flex flex-col items-center gap-3 text-center shadow-sm"
            style={cardStyle}
          >
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: accent }}>
              <QrCode className="w-4 h-4" />
              {feat.qrCheckinLabel} — {guestName}
            </div>
            <div className="p-3 bg-white rounded-xl border shadow-sm" style={{ borderColor }}>
              <QrCodeImage
                value={qrPayload}
                size={112}
                darkColor="#181715"
                lightColor="#FFFFFF"
                alt={`Kode QR Check-in ${guestName}`}
              />
            </div>
            <p className="text-xs leading-relaxed" style={{ color: mutedColor }}>{feat.qrCheckinNote}</p>
          </div>
        );

      case 'livestream': {
        const embedUrl = getVideoEmbedUrl(feat.preweddingVideoUrl);
        return (
          <div className="max-w-md mx-auto space-y-3">
            {invitation?.liveStreamUrl?.trim() && (
              <div className="rounded-2xl border p-4 text-center space-y-2 shadow-sm" style={cardStyle}>
                <a
                  href={invitation.liveStreamUrl}
                  target={interactiveCanvas ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  onClick={(e) => { if (interactiveCanvas) e.preventDefault(); }}
                  className={`${noPtr} inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold`}
                  style={{ backgroundColor: accent, color: p.accentInk }}
                >
                  <Video className="w-4 h-4" />
                  {feat.liveStreamLabel}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
            {feat.preweddingVideoUrl.trim() && (
              <div className="rounded-2xl border p-3 space-y-2 shadow-sm" style={cardStyle}>
                <p className="text-xs font-semibold text-center">{feat.preweddingVideoLabel}</p>
                {embedUrl ? (
                  <div className="aspect-video rounded-xl overflow-hidden bg-black/90">
                    <iframe
                      src={embedUrl}
                      title={feat.preweddingVideoLabel}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <a
                    href={feat.preweddingVideoUrl}
                    target={interactiveCanvas ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    onClick={(e) => { if (interactiveCanvas) e.preventDefault(); }}
                    className={`${noPtr} inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border w-full`}
                    style={{ borderColor, color: textColor }}
                  >
                    <Play className="w-3.5 h-3.5" />
                    Tonton {feat.preweddingVideoLabel}
                  </a>
                )}
              </div>
            )}
            {!invitation?.liveStreamUrl?.trim() && !feat.preweddingVideoUrl.trim() && (
              <div className="rounded-2xl border border-dashed p-5 text-center text-xs" style={{ borderColor, color: mutedColor }}>
                <Video className="w-5 h-5 mx-auto mb-1 opacity-60" />
                Isi URL Live Streaming atau Video Pre-wedding di tab Fitur.
              </div>
            )}
          </div>
        );
      }

      case 'fontColor':
      default:
        return (
          <div
            className="max-w-sm mx-auto rounded-2xl border p-5 text-center space-y-3 shadow-sm"
            style={cardStyle}
          >
            <Palette className="w-6 h-6 mx-auto" style={{ color: accent }} />
            <p className="font-display text-xl font-medium capitalize">{theme.typographyStyle}</p>
            <div className="flex items-center justify-center gap-2">
              {[
                { label: 'Latar', color: p.bg },
                { label: 'Kartu', color: p.surface },
                { label: 'Teks', color: p.text },
                { label: 'Aksen', color: p.accent },
              ].map((sw) => (
                <div key={sw.label} className="space-y-1 text-center">
                  <div className="w-8 h-8 rounded-full border border-black/15 mx-auto" style={{ backgroundColor: sw.color }} />
                  <p className="text-[9.5px]" style={{ color: mutedColor }}>{sw.label}</p>
                </div>
              ))}
            </div>
          </div>
        );
    }
  };

  const blocks = page.blocks ?? {};
  const eyebrowTr: BlockTransform = blocks.eyebrow ?? {};
  const headingTr: BlockTransform = blocks.heading ?? {};
  const descTr: BlockTransform = blocks.description ?? {};
  const contentTr: BlockTransform = blocks.content ?? {};

  const showEyebrow = !page.hideHeader && !eyebrowTr.hidden && Boolean((eyebrowTr.text ?? page.eyebrow)?.trim());
  const showHeading = !page.hideHeader && !headingTr.hidden && Boolean((headingTr.text ?? page.heading)?.trim());
  const showDesc = !page.hideHeader && !descTr.hidden && Boolean((descTr.text ?? page.description)?.trim());
  const showContent = !page.hideCard && !contentTr.hidden;
  const allHidden = !showEyebrow && !showHeading && !showDesc && !showContent;

  const renderInteractiveBlock = (
    blockId: 'eyebrow' | 'heading' | 'description' | 'content',
    label: string,
    tr: BlockTransform,
    children: React.ReactNode
  ) => {
    const isSelected = interactiveCanvas && selectedBlockId === blockId;
    const isInlineEditing = interactiveCanvas && inlineEditingBlockId === blockId;
    const tx = tr.x ?? 0;
    const ty = tr.y ?? 0;
    const rot = tr.rotation ?? 0;
    const sc = tr.scale ?? 1;
    const hasTransform = tx !== 0 || ty !== 0 || rot !== 0 || sc !== 1;
    const layers = resolveAnimationLayers(tr);
    const animKey = `${blockId}-${getAnimationLayersKey(layers)}-${animReplayKey}`;

    const style: React.CSSProperties = {
      ...(hasTransform ? { transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sc})` } : {}),
      ...(tr.opacity !== undefined ? { opacity: tr.opacity } : {}),
      ...(tr.align ? { textAlign: tr.align } : {}),
      ...(tr.bgColor ? { backgroundColor: tr.bgColor } : {}),
      ...(tr.borderColor
        ? { borderColor: tr.borderColor, borderStyle: 'solid', borderWidth: tr.borderWidth ?? 1 }
        : tr.borderWidth
          ? { borderWidth: tr.borderWidth, borderStyle: 'solid', borderColor }
          : {}),
      ...(tr.borderRadius !== undefined ? { borderRadius: `${tr.borderRadius}px` } : {}),
      ...(tr.padding !== undefined ? { padding: `${tr.padding}px` } : {}),
    };

    const inner = (
      <div
        key={animKey}
        data-feature-block={blockId}
        onPointerDown={
          interactiveCanvas && !isInlineEditing
            ? (e) => {
                e.stopPropagation();
                onBlockPointerDown?.(blockId, e);
              }
            : isInlineEditing
              ? (e) => e.stopPropagation()
              : undefined
        }
        onDoubleClick={
          interactiveCanvas && onBlockDoubleClick
            ? (e) => {
                e.stopPropagation();
                onBlockDoubleClick(blockId, e);
              }
            : undefined
        }
        className={`relative transition-shadow ${
          interactiveCanvas
            ? isSelected
              ? `outline-2 outline-[#00c4cc] outline-offset-2 rounded-lg ${isInlineEditing ? 'cursor-text' : 'cursor-move'} select-none`
              : 'hover:outline hover:outline-dashed hover:outline-[#00c4cc]/70 hover:outline-offset-2 rounded-lg cursor-pointer select-none'
            : ''
        }`}
        style={{
          ...style,
          zIndex: isInlineEditing ? 50 : isSelected ? 35 : undefined,
        }}
      >
        {isSelected && !isInlineEditing && (
          <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap rounded bg-[#00c4cc] px-1.5 py-0.5 text-[9px] font-bold text-[#0e1318] shadow">
            {label}
          </span>
        )}
        {isSelected && !isInlineEditing && onBlockHandlePointerDown && (
          <CornerAndRotateHandles
            onHandlePointerDown={(handle, e) => onBlockHandlePointerDown(blockId, handle, e)}
          />
        )}
        {isInlineEditing ? (
          <InlineFeatureBlockEditor
            initialValue={inlineInitialText}
            onCommit={(nextVal) => onBlockInlineCommit?.(blockId, nextVal)}
            onCancel={() => onBlockInlineCancel?.()}
          />
        ) : (
          children
        )}
      </div>
    );

    if (layers.length === 0 || isInlineEditing) return inner;
    return (
      <AnimatedLayerStack key={animKey} layers={layers} active>
        {inner}
      </AnimatedLayerStack>
    );
  };

  const effectiveEyebrow = eyebrowTr.text ?? page.eyebrow;
  const effectiveHeading = headingTr.text ?? page.heading;
  const effectiveDesc = descTr.text ?? page.description;

  return (
    <section
      id={`inv-sec-${page.id}`}
      className={`relative w-full overflow-hidden ${
        embedded
          ? 'h-full flex flex-col justify-center px-5 py-8 overflow-y-auto preview-scroll'
          : 'py-16 sm:py-22 px-6 border-b'
      }`}
      style={{
        backgroundColor: bg,
        color: textColor,
        borderColor,
        ...(customFontFamily ? { fontFamily: customFontFamily } : {}),
        ...(padPx !== undefined ? { padding: `${padPx}px` } : {}),
      }}
    >
      {!page.hideBgImage && page.bgImageUrl?.trim() && (
        <img
          src={page.bgImageUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          style={{ opacity: page.bgOpacity ?? 0.25 }}
        />
      )}
      <div className={`relative z-10 w-full ${embedded ? 'space-y-4' : 'max-w-3xl mx-auto space-y-6'}`}>
        {(showEyebrow || showHeading || showDesc) && (
          <div className="text-center space-y-1.5">
            {showEyebrow &&
              renderInteractiveBlock(
                'eyebrow',
                'Label Atas',
                eyebrowTr,
                <p
                  className="text-[11px] uppercase tracking-[0.22em] font-medium"
                  style={{
                    color: eyebrowTr.color ?? accent,
                    ...(eyebrowTr.fontFamily ? { fontFamily: eyebrowTr.fontFamily } : {}),
                    ...(eyebrowTr.fontSize ? { fontSize: `${eyebrowTr.fontSize}px` } : {}),
                    ...(eyebrowTr.fontWeight ? { fontWeight: eyebrowTr.fontWeight } : {}),
                    ...(eyebrowTr.italic ? { fontStyle: 'italic' } : {}),
                    ...(eyebrowTr.align ? { textAlign: eyebrowTr.align } : {}),
                  }}
                >
                  {effectiveEyebrow}
                </p>
              )}
            {showHeading &&
              renderInteractiveBlock(
                'heading',
                'Judul Utama',
                headingTr,
                <h3
                  className={`font-display font-medium ${
                    headingTr.fontSize || customHeadingSize
                      ? ''
                      : embedded
                        ? 'text-2xl'
                        : 'text-3xl sm:text-4xl'
                  }`}
                  style={{
                    ...(headingTr.color ? { color: headingTr.color } : {}),
                    ...(headingTr.fontFamily
                      ? { fontFamily: headingTr.fontFamily }
                      : customFontFamily
                        ? { fontFamily: customFontFamily }
                        : {}),
                    ...(headingTr.fontSize
                      ? { fontSize: `${headingTr.fontSize}px`, lineHeight: 1.15 }
                      : customHeadingSize
                        ? { fontSize: customHeadingSize, lineHeight: 1.15 }
                        : {}),
                    ...(headingTr.fontWeight ? { fontWeight: headingTr.fontWeight } : {}),
                    ...(headingTr.italic ? { fontStyle: 'italic' } : {}),
                    ...(headingTr.align ? { textAlign: headingTr.align } : {}),
                  }}
                >
                  {effectiveHeading}
                </h3>
              )}
            {showDesc &&
              renderInteractiveBlock(
                'description',
                'Deskripsi',
                descTr,
                <p
                  className="text-xs leading-relaxed max-w-md mx-auto"
                  style={{
                    color: descTr.color ?? mutedColor,
                    ...(descTr.fontFamily ? { fontFamily: descTr.fontFamily } : {}),
                    ...(descTr.fontSize ? { fontSize: `${descTr.fontSize}px` } : {}),
                    ...(descTr.fontWeight ? { fontWeight: descTr.fontWeight } : {}),
                    ...(descTr.italic ? { fontStyle: 'italic' } : {}),
                    ...(descTr.align ? { textAlign: descTr.align } : {}),
                  }}
                >
                  {effectiveDesc}
                </p>
              )}
          </div>
        )}
        {showContent
          ? renderInteractiveBlock('content', 'Kartu Fitur', contentTr, renderContent())
          : allHidden && interactiveCanvas
            ? (
              <div
                className="rounded-xl border border-dashed px-4 py-8 text-center text-[11px] opacity-75"
                style={{ borderColor, color: mutedColor }}
              >
                Kanvas Kosong Bebas — pulihkan blok di panel kiri atau tambah elemen lewat toolbar atas.
              </div>
            )
            : !showContent && interactiveCanvas
              ? (
                <div
                  className="rounded-xl border border-dashed px-4 py-5 text-center text-[10.5px] opacity-75"
                  style={{ borderColor, color: mutedColor }}
                >
                  Kartu Fitur disembunyikan — aktifkan lagi di panel kiri jika diperlukan.
                </div>
              )
              : null}
      </div>
    </section>
  );
};
