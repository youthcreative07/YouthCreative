import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  Copy,
  CreditCard,
  ExternalLink,
  Gift,
  Heart,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  MapPin,
  MessageSquare,
  Palette,
  Pause,
  Play,
  QrCode,
  Share2,
  SmilePlus,
  UserCog,
  Video,
} from 'lucide-react';
import { resolveInvitationFeatures } from '../lib/invitationFeatures';
import {
  buildGoogleCalendarUrl,
  copyTextToClipboard,
  createQrCodePattern,
} from '../lib/storage';
import type {
  CanvasSectionId,
  CustomCanvasElement,
  Invitation,
  InvitationFeatureWidgetKind,
  ThemeTemplate,
} from '../types';

export interface FeatureWidgetMeta {
  kind: InvitationFeatureWidgetKind;
  label: string;
  shortLabel: string;
  defaultWidth: number;
  defaultY: number;
}

export const FEATURE_WIDGET_CATALOG: FeatureWidgetMeta[] = [
  { kind: 'maps', label: 'Navigasi Maps', shortLabel: 'Maps', defaultWidth: 196, defaultY: 78 },
  { kind: 'countdown', label: 'Countdown & Save to Calendar', shortLabel: 'Countdown', defaultWidth: 230, defaultY: 72 },
  { kind: 'music', label: 'Musik Latar Custom', shortLabel: 'Musik', defaultWidth: 190, defaultY: 84 },
  { kind: 'share', label: 'Tombol Share Cepat', shortLabel: 'Share', defaultWidth: 184, defaultY: 84 },
  { kind: 'rsvp', label: 'RSVP & Buku Ucapan', shortLabel: 'RSVP', defaultWidth: 196, defaultY: 78 },
  { kind: 'reply', label: 'Balas & Stiker Ucapan', shortLabel: 'Stiker', defaultWidth: 215, defaultY: 76 },
  { kind: 'story', label: 'Love Story', shortLabel: 'Love Story', defaultWidth: 235, defaultY: 70 },
  { kind: 'envelope', label: 'Amplop Digital', shortLabel: 'Amplop', defaultWidth: 240, defaultY: 72 },
  { kind: 'gift', label: 'Kado Fisik (Gift Registry)', shortLabel: 'Kado Fisik', defaultWidth: 235, defaultY: 72 },
  { kind: 'autoscroll', label: 'Auto Scroll', shortLabel: 'Auto Scroll', defaultWidth: 170, defaultY: 86 },
  { kind: 'revisions', label: 'Revisi Tanpa Batas', shortLabel: 'Revisi', defaultWidth: 225, defaultY: 84 },
  { kind: 'gallery', label: 'Galeri Foto HD', shortLabel: 'Galeri HD', defaultWidth: 235, defaultY: 70 },
  { kind: 'clientAdmin', label: 'Panel Admin Mandiri', shortLabel: 'Self-Service', defaultWidth: 220, defaultY: 82 },
  { kind: 'qr', label: 'QR Check-in Tamu', shortLabel: 'QR Tamu', defaultWidth: 220, defaultY: 76 },
  { kind: 'livestream', label: 'Live Stream & Video Pre-wed', shortLabel: 'Live & Video', defaultWidth: 215, defaultY: 78 },
  { kind: 'fontColor', label: 'Gaya Font & Warna Tema', shortLabel: 'Font & Warna', defaultWidth: 205, defaultY: 82 },
];

export interface FeatureWidgetCallbacks {
  invitation?: Invitation | null;
  theme?: ThemeTemplate | null;
  guestName?: string;
  isPlaying?: boolean;
  isAutoScrolling?: boolean;
  onToggleMusic?: () => void;
  onToggleAutoScroll?: () => void;
  onQuickShare?: () => void;
  onScrollToSection?: (sectionId: CanvasSectionId) => void;
}

interface FeatureWidgetViewProps extends FeatureWidgetCallbacks {
  el: CustomCanvasElement;
  fallbackTextColor: string;
  fallbackAccentColor: string;
  interactiveCanvas?: boolean;
}

function getCountdownShort(dateStr?: string, startTime?: string): string {
  if (!dateStr) return 'H-14';
  const safeTime = startTime && /^\d{2}:\d{2}$/.test(startTime) ? startTime : '09:00';
  const diff = new Date(`${dateStr}T${safeTime}:00`).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) return 'Hari H';
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  return `${d}h ${h}j ${m}m`;
}

export const FeatureWidgetView: React.FC<FeatureWidgetViewProps> = ({
  el,
  fallbackTextColor,
  fallbackAccentColor,
  interactiveCanvas = false,
  invitation,
  theme,
  guestName,
  isPlaying = false,
  isAutoScrolling = false,
  onToggleMusic,
  onToggleAutoScroll,
  onQuickShare,
  onScrollToSection,
}) => {
  const [copied, setCopied] = useState(false);
  const kind = el.featureKind ?? 'maps';
  const feat = useMemo(() => resolveInvitationFeatures(invitation), [invitation]);
  const qrPattern = useMemo(
    () =>
      createQrCodePattern(
        `${invitation?.slug ?? 'demo'}:${guestName || 'Tamu Undangan'}`
      ),
    [invitation?.slug, guestName]
  );

  const isDark = theme?.palette.isDark ?? false;
  const bg = el.bgColor ?? (isDark ? 'rgba(20,18,16,0.92)' : 'rgba(255,253,249,0.94)');
  const textColor = el.color ?? fallbackTextColor;
  const accent = el.borderColor ?? fallbackAccentColor;
  const radius = el.borderRadius ?? 14;
  const cardStyle: React.CSSProperties = {
    backgroundColor: bg,
    color: textColor,
    borderColor: `${accent}88`,
    borderWidth: `${el.borderWidth ?? 1}px`,
    borderStyle: 'solid',
    borderRadius: `${radius}px`,
    fontFamily: el.fontFamily,
  };
  const livePointer = interactiveCanvas ? 'pointer-events-none' : 'pointer-events-auto';

  const handleCopyValue = async (val: string) => {
    if (interactiveCanvas || !val) return;
    const ok = await copyTextToClipboard(val);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  if (kind === 'maps') {
    const mapsUrl = invitation?.akad.mapsUrl || '#';
    const label = el.content?.trim() || feat.mapsButtonLabel;
    return (
      <a
        href={mapsUrl}
        target={interactiveCanvas ? undefined : '_blank'}
        rel="noopener noreferrer"
        onClick={(e) => {
          if (interactiveCanvas) e.preventDefault();
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-3.5 py-2 shadow-md backdrop-blur-sm flex items-center justify-center gap-2 text-xs font-semibold hover:opacity-90 transition-opacity`}
      >
        <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        <span className="truncate">{label}</span>
      </a>
    );
  }

  if (kind === 'countdown') {
    const calUrl = invitation ? buildGoogleCalendarUrl(invitation) : '#';
    return (
      <div style={cardStyle} className={`${livePointer} w-full px-3 py-2.5 shadow-md backdrop-blur-sm space-y-1.5 text-center`}>
        <p className="text-[10px] uppercase tracking-wider opacity-75">
          {el.content?.trim() || 'Menuju Hari H'}
        </p>
        <p className="font-mono-data text-sm font-bold" style={{ color: accent }}>
          {getCountdownShort(invitation?.akad.date, invitation?.akad.startTime)}
        </p>
        {feat.showSaveCalendar && (
          <a
            href={calUrl}
            target={interactiveCanvas ? undefined : '_blank'}
            rel="noopener noreferrer"
            onClick={(e) => {
              if (interactiveCanvas) e.preventDefault();
            }}
            className="inline-flex items-center gap-1 text-[10px] font-medium underline underline-offset-2"
            style={{ color: accent }}
          >
            <CalendarPlus className="w-3 h-3" />
            {feat.calendarButtonLabel}
          </a>
        )}
      </div>
    );
  }

  if (kind === 'music') {
    return (
      <button
        type="button"
        onClick={() => {
          if (!interactiveCanvas) onToggleMusic?.();
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-3.5 py-2 shadow-md backdrop-blur-sm flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:opacity-90`}
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        ) : (
          <Play className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        )}
        <span className="truncate">{el.content?.trim() || invitation?.music.title || feat.musicLabel}</span>
      </button>
    );
  }

  if (kind === 'share') {
    return (
      <button
        type="button"
        onClick={() => {
          if (!interactiveCanvas) onQuickShare?.();
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-3.5 py-2 shadow-md backdrop-blur-sm flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:opacity-90`}
      >
        <Share2 className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        <span className="truncate">{el.content?.trim() || feat.shareButtonLabel}</span>
      </button>
    );
  }

  if (kind === 'rsvp') {
    return (
      <button
        type="button"
        onClick={() => {
          if (!interactiveCanvas) onScrollToSection?.('rsvp');
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-3.5 py-2 shadow-md backdrop-blur-sm flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:opacity-90`}
      >
        <MessageSquare className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        <span className="truncate">{el.content?.trim() || feat.rsvpHeading}</span>
      </button>
    );
  }

  if (kind === 'reply') {
    return (
      <button
        type="button"
        onClick={() => {
          if (!interactiveCanvas) onScrollToSection?.('rsvp');
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-3 py-2 shadow-md backdrop-blur-sm flex flex-col items-center gap-1 cursor-pointer`}
      >
        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold">
          <SmilePlus className="w-3.5 h-3.5" style={{ color: accent }} />
          {el.content?.trim() || 'Balas & Stiker Ucapan'}
        </span>
        <span className="text-sm leading-none tracking-wider">
          {feat.wishStickers.slice(0, 5).join(' ')}
        </span>
      </button>
    );
  }

  if (kind === 'story') {
    const first = invitation?.loveStory[0];
    return (
      <button
        type="button"
        onClick={() => {
          if (!interactiveCanvas) onScrollToSection?.('gallery');
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-3 py-2.5 shadow-md backdrop-blur-sm text-left space-y-0.5 cursor-pointer`}
      >
        <p className="text-[10px] font-semibold flex items-center gap-1.5" style={{ color: accent }}>
          <Heart className="w-3 h-3 shrink-0" />
          {el.content?.trim() || 'Love Story'} {first ? `· ${first.year}` : ''}
        </p>
        <p className="text-[11px] font-medium truncate">
          {first?.title || 'Perjalanan Cinta Kami'}
        </p>
      </button>
    );
  }

  if (kind === 'envelope') {
    const bank = invitation?.bankAccounts[0];
    return (
      <div style={cardStyle} className={`${livePointer} w-full px-3 py-2.5 shadow-md backdrop-blur-sm text-left space-y-1`}>
        <p className="text-[10px] font-semibold flex items-center gap-1.5" style={{ color: accent }}>
          <CreditCard className="w-3 h-3 shrink-0" />
          {el.content?.trim() || feat.envelopeHeading}
        </p>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] opacity-80 truncate">{bank?.bankName || 'BCA'}</p>
            <p className="font-mono-data text-[11px] font-bold truncate">{bank?.accountNumber || '1234 5678 90'}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyValue(bank?.accountNumber || '')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[9.5px] font-medium shrink-0 cursor-pointer"
            style={{ borderColor: accent, color: accent }}
          >
            {copied ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
            {copied ? 'Disalin' : 'Salin'}
          </button>
        </div>
      </div>
    );
  }

  if (kind === 'gift') {
    const addr = invitation?.giftAddress;
    return (
      <div style={cardStyle} className={`${livePointer} w-full px-3 py-2.5 shadow-md backdrop-blur-sm text-left space-y-1`}>
        <p className="text-[10px] font-semibold flex items-center gap-1.5" style={{ color: accent }}>
          <Gift className="w-3 h-3 shrink-0" />
          {el.content?.trim() || feat.giftRegistryHeading}
        </p>
        <p className="text-[10px] opacity-85 line-clamp-2">
          {addr?.address || 'Alamat pengiriman kado fisik'}
        </p>
        <button
          type="button"
          onClick={() =>
            void handleCopyValue(`${addr?.recipient ?? ''} - ${addr?.address ?? ''}`)
          }
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9.5px] font-medium cursor-pointer"
          style={{ borderColor: accent, color: accent }}
        >
          {copied ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
          {copied ? 'Alamat Disalin' : feat.giftCopyLabel}
        </button>
      </div>
    );
  }

  if (kind === 'autoscroll') {
    return (
      <button
        type="button"
        onClick={() => {
          if (!interactiveCanvas) onToggleAutoScroll?.();
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-3.5 py-2 shadow-md backdrop-blur-sm flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer hover:opacity-90`}
      >
        {isAutoScrolling ? (
          <Pause className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        )}
        <span className="truncate">
          {isAutoScrolling ? 'Stop Scroll' : el.content?.trim() || feat.autoScrollLabel}
        </span>
      </button>
    );
  }

  if (kind === 'revisions') {
    return (
      <div style={cardStyle} className={`${livePointer} w-full px-3 py-2 shadow-md backdrop-blur-sm flex items-center justify-center gap-1.5 text-[10.5px] font-semibold`}>
        <InfinityIcon className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        <span className="truncate">{el.content?.trim() || feat.revisionsLabel}</span>
      </div>
    );
  }

  if (kind === 'gallery') {
    const photos = (invitation?.galleryPhotos ?? []).slice(0, 3);
    return (
      <button
        type="button"
        onClick={() => {
          if (!interactiveCanvas) onScrollToSection?.('gallery');
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-2.5 py-2 shadow-md backdrop-blur-sm space-y-1.5 cursor-pointer`}
      >
        <p className="text-[10px] font-semibold flex items-center justify-center gap-1" style={{ color: accent }}>
          <ImageIcon className="w-3 h-3" />
          {el.content?.trim() || `${feat.galleryHeading} (${invitation?.galleryPhotos.length ?? 0})`}
        </p>
        {photos.filter((u) => u?.trim()).length > 0 && (
          <div className="grid grid-cols-3 gap-1">
            {photos.filter((u) => u?.trim()).map((url, idx) => (
              <div key={idx} className="aspect-square rounded overflow-hidden">
                <img src={url.trim()} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </button>
    );
  }

  if (kind === 'clientAdmin') {
    return (
      <div style={cardStyle} className={`${livePointer} w-full px-3 py-2 shadow-md backdrop-blur-sm flex items-center justify-center gap-1.5 text-[10.5px] font-semibold`}>
        <UserCog className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        <span className="truncate">{el.content?.trim() || 'Panel Admin Mandiri'}</span>
      </div>
    );
  }

  if (kind === 'qr') {
    return (
      <div style={cardStyle} className={`${livePointer} w-full px-3 py-2 shadow-md backdrop-blur-sm flex items-center justify-between gap-2 text-left`}>
        <div className="min-w-0 space-y-0.5">
          <p className="text-[10px] font-semibold flex items-center gap-1 truncate" style={{ color: accent }}>
            <QrCode className="w-3 h-3 shrink-0" />
            {el.content?.trim() || feat.qrCheckinLabel}
          </p>
          <p className="text-[9.5px] opacity-80 truncate">{guestName || 'Tamu Undangan'}</p>
        </div>
        <div className="p-1 bg-white rounded border shrink-0" style={{ borderColor: `${accent}55` }}>
          <svg width="34" height="34" viewBox="0 0 11 11" shapeRendering="crispEdges" className="block">
            {qrPattern.map((row, rIdx) =>
              row.map((cell, cIdx) =>
                cell ? (
                  <rect key={`${rIdx}-${cIdx}`} x={cIdx} y={rIdx} width="1" height="1" fill="#181715" />
                ) : null
              )
            )}
          </svg>
        </div>
      </div>
    );
  }

  if (kind === 'livestream') {
    const targetUrl = invitation?.liveStreamUrl?.trim() || feat.preweddingVideoUrl.trim() || '#';
    const label = el.content?.trim() || (invitation?.liveStreamUrl?.trim() ? feat.liveStreamLabel : feat.preweddingVideoLabel);
    return (
      <a
        href={targetUrl}
        target={interactiveCanvas ? undefined : '_blank'}
        rel="noopener noreferrer"
        onClick={(e) => {
          if (interactiveCanvas) e.preventDefault();
        }}
        style={cardStyle}
        className={`${livePointer} w-full px-3.5 py-2 shadow-md backdrop-blur-sm flex items-center justify-center gap-1.5 text-xs font-semibold hover:opacity-90`}
      >
        <Video className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
        <span className="truncate">{label}</span>
        <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
      </a>
    );
  }

  // fontColor
  return (
    <div style={cardStyle} className={`${livePointer} w-full px-3 py-2 shadow-md backdrop-blur-sm flex items-center justify-between gap-2`}>
      <span className="text-[10px] font-semibold flex items-center gap-1 truncate">
        <Palette className="w-3 h-3 shrink-0" style={{ color: accent }} />
        {el.content?.trim() || (theme?.typographyStyle ?? 'Tema')}
      </span>
      <span className="flex items-center gap-1 shrink-0">
        {[theme?.palette.bg, theme?.palette.accent, theme?.palette.text].filter(Boolean).map((c, idx) => (
          <span
            key={idx}
            className="w-3 h-3 rounded-full border border-black/15"
            style={{ backgroundColor: c }}
          />
        ))}
      </span>
    </div>
  );
};
