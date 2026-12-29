import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Gift,
  Heart,
  ListMusic,
  MapPin,
  MessageSquare,
  Music,
  Palette,
  Pause,
  Play,
  QrCode,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Type,
  Video,
  X,
} from 'lucide-react';
import { audioEngine, MUSIC_PRESETS } from '../../lib/audio';
import {
  buildShareMessage,
  getAutoScrollPxPerSecond,
  getVideoEmbedUrl,
  resolveInvitationFeatures,
} from '../../lib/invitationFeatures';
import {
  buildGoogleCalendarUrl,
  copyTextToClipboard,
  createQrCodePattern,
  downloadIcsCalendar,
  formatIndonesianDate,
} from '../../lib/storage';
import { useBodyScrollLock } from '../../lib/useBodyScrollLock';
import type {
  AttendanceStatus,
  Invitation,
  MusicPresetId,
  RsvpEntry,
  RsvpReply,
} from '../../types';
import { ResilientImage } from '../ResilientImage';
import type { ThemeComponentProps, ThemeTierKey } from './types';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function computeCountdown(dateStr: string, startTime: string): CountdownParts {
  const safeTime = /^\d{2}:\d{2}$/.test(startTime) ? startTime : '09:00';
  const target = new Date(`${dateStr}T${safeTime}:00`).getTime();
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isPast: false,
  };
}

export function getGoogleMapsEmbedUrl(
  mapsUrl?: string,
  venue?: string,
  address?: string
): string {
  const queryText = [venue, address].filter(Boolean).join(', ').trim();
  if (queryText) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(queryText)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  }
  if (mapsUrl && mapsUrl.trim()) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(mapsUrl.trim())}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  }
  return 'https://maps.google.com/maps?q=Jakarta%2C%20Indonesia&t=&z=13&ie=UTF8&iwloc=&output=embed';
}

export const KINTSUGI_FONT_OPTIONS = [
  {
    id: 'editorial-serif',
    label: 'Editorial Serif',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: 'classic-playfair',
    label: 'Classic Playfair',
    displayFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: 'imperial-cinzel',
    label: 'Royal Cinzel',
    displayFont: '"Cinzel", Georgia, serif',
    bodyFont: '"Lora", Georgia, serif',
  },
  {
    id: 'poetic-lora',
    label: 'Romantic Lora',
    displayFont: '"Lora", Georgia, serif',
    bodyFont: '"Inter", system-ui, sans-serif',
  },
] as const;

export type KintsugiFontId = (typeof KINTSUGI_FONT_OPTIONS)[number]['id'];

export const KINTSUGI_ACCENT_PRESETS_OBSIDIAN = [
  { label: 'Classic Gold', hex: '#D4AF37' },
  { label: 'Champagne', hex: '#C5A880' },
  { label: 'Rose Gold', hex: '#E0A39A' },
  { label: 'Silver Mist', hex: '#CBD5E1' },
];

export const KINTSUGI_ACCENT_PRESETS_IVORY = [
  { label: 'Antique Gold', hex: '#B58E43' },
  { label: 'Champagne Bronze', hex: '#9E7B36' },
  { label: 'Deep Emerald', hex: '#2D5A4B' },
  { label: 'Royal Burgundy', hex: '#7C2D3B' },
];

export function useInvitationEngine(
  props: ThemeComponentProps,
  tier: ThemeTierKey
) {
  const {
    invitation,
    theme,
    guestName,
    rsvps,
    onSubmitRsvp,
    onReplyRsvp,
    embedded = false,
    externalCoverOpen,
    onCoverOpenChange,
    externalPlaying,
    onPlayingChange,
    scrollContainerRef,
  } = props;

  const [internalCoverOpen, setInternalCoverOpen] = useState(false);
  const [internalPlaying, setInternalPlaying] = useState(false);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    computeCountdown(invitation.akad.date, invitation.akad.startTime)
  );

  // Kintsugi live personalization state (honors customDesign or user interaction)
  const [customAccent, setCustomAccent] = useState<string>(
    theme.customDesign?.accentColor || theme.palette.accent
  );
  const [customFontId, setCustomFontId] = useState<KintsugiFontId>('editorial-serif');
  const [customMusicPreset, setCustomMusicPreset] = useState<MusicPresetId>(
    invitation.music.preset
  );
  const [showPersonalizer, setShowPersonalizer] = useState(false);
  const [showMusicPicker, setShowMusicPicker] = useState(false);

  // RSVP & Wish state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpStatus, setRsvpStatus] = useState<AttendanceStatus>('Hadir');
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpSticker, setRsvpSticker] = useState('');
  const [rsvpError, setRsvpError] = useState('');
  const [rsvpSuccess, setRsvpSuccess] = useState(false);

  // Reply state (Dalkom & Kintsugi)
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState(guestName || '');
  const [replyText, setReplyText] = useState('');
  const [replySticker, setReplySticker] = useState('');
  const [localReplies, setLocalReplies] = useState<Record<string, RsvpReply[]>>({});

  const localScrollRef = useRef<HTMLDivElement | null>(null);
  const containerRef = scrollContainerRef ?? localScrollRef;
  const observerRootRef = embedded ? containerRef : undefined;

  const isCoverHidden = Boolean(theme.customDesign?.sections?.cover?.hidden);
  const isCoverOpen = isCoverHidden
    ? true
    : externalCoverOpen !== undefined
      ? externalCoverOpen
      : internalCoverOpen;
  const isPlaying = externalPlaying !== undefined ? externalPlaying : internalPlaying;

  useBodyScrollLock(!embedded && !isCoverHidden && !isCoverOpen);

  useEffect(() => {
    setCustomAccent(theme.customDesign?.accentColor || theme.palette.accent);
  }, [theme.id, theme.customDesign?.accentColor, theme.palette.accent]);

  useEffect(() => {
    setCustomMusicPreset(invitation.music.preset);
  }, [invitation.music.preset]);

  useEffect(() => {
    const cleanGuest = guestName?.trim() || '';
    if (cleanGuest && cleanGuest !== 'Tamu Undangan') {
      setRsvpName(cleanGuest);
      setReplyAuthor(cleanGuest);
    }
  }, [guestName]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setPrefersReducedMotion(media.matches);
    const handler = (ev: MediaQueryListEvent) => setPrefersReducedMotion(ev.matches);
    media.addEventListener?.('change', handler);
    return () => media.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    const tick = () =>
      setCountdown(computeCountdown(invitation.akad.date, invitation.akad.startTime));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [invitation.akad.date, invitation.akad.startTime]);

  // Smooth auto-scroll (Dalkom & Kintsugi feature, stops automatically on reduced motion or manual wheel/touch)
  useEffect(() => {
    if (!isAutoScrolling || !isCoverOpen || prefersReducedMotion || tier === 'sora') {
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();
    const pxPerSec = getAutoScrollPxPerSecond(
      invitation.features?.autoScrollSpeed ?? 'sedang'
    );

    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      if (embedded && containerRef.current) {
        const el = containerRef.current;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
          setIsAutoScrolling(false);
          return;
        }
        el.scrollTop += pxPerSec * dt;
      } else {
        const doc = document.documentElement;
        if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
          setIsAutoScrolling(false);
          return;
        }
        window.scrollBy(0, pxPerSec * dt);
      }
      rafId = window.requestAnimationFrame(step);
    };

    const stopOnUserInput = () => setIsAutoScrolling(false);
    const scrollTarget: EventTarget = embedded && containerRef.current ? containerRef.current : window;
    scrollTarget.addEventListener('wheel', stopOnUserInput, { passive: true });
    scrollTarget.addEventListener('touchstart', stopOnUserInput, { passive: true });

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      scrollTarget.removeEventListener('wheel', stopOnUserInput);
      scrollTarget.removeEventListener('touchstart', stopOnUserInput);
    };
  }, [isAutoScrolling, isCoverOpen, prefersReducedMotion, tier, embedded, containerRef, invitation.features?.autoScrollSpeed]);

  const setCoverOpen = (open: boolean) => {
    setInternalCoverOpen(open);
    onCoverOpenChange?.(open);
  };

  const setPlaying = (playing: boolean) => {
    setInternalPlaying(playing);
    onPlayingChange?.(playing);
  };

  const handleOpenInvitation = () => {
    setCoverOpen(true);
    if (feat.showMusic && !isPlaying) {
      const started = audioEngine.start(customMusicPreset, invitation.music.customUrl);
      setPlaying(started);
    }
  };

  const handleToggleMusic = () => {
    if (isPlaying) {
      audioEngine.stop();
      setPlaying(false);
    } else {
      const started = audioEngine.start(customMusicPreset, invitation.music.customUrl);
      setPlaying(started);
    }
  };

  const handleChangeMusicPreset = (nextPreset: MusicPresetId) => {
    setCustomMusicPreset(nextPreset);
    if (isPlaying) {
      audioEngine.stop();
      const started = audioEngine.start(nextPreset, invitation.music.customUrl);
      setPlaying(started);
    }
  };

  const handleCopy = async (id: string, value: string) => {
    await copyTextToClipboard(value);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  const handleQuickShare = async () => {
    const shareUrl = `${window.location.origin}/${invitation.slug}`;
    const text = buildShareMessage(feat.shareMessageTemplate, invitation, shareUrl);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Undangan Pernikahan ${invitation.groom.nickname} & ${invitation.bride.nickname}`,
          text,
          url: shareUrl,
        });
        setShareFeedback('Dibagikan');
        window.setTimeout(() => setShareFeedback(null), 2000);
        return;
      } catch {
        // Fallback to copy
      }
    }
    await copyTextToClipboard(text);
    setShareFeedback('Link Disalin');
    window.setTimeout(() => setShareFeedback(null), 2000);
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpError('');
    if (!rsvpName.trim()) {
      setRsvpError('Mohon isi nama Anda terlebih dahulu.');
      return;
    }
    onSubmitRsvp({
      invitationSlug: invitation.slug,
      guestName: rsvpName.trim(),
      status: rsvpStatus,
      guestCount: rsvpStatus === 'Tidak Hadir' ? 0 : Math.max(1, rsvpCount),
      message: rsvpMessage.trim() || 'Selamat menempuh hidup baru, semoga sakinah mawaddah warahmah.',
      sticker: tier !== 'sora' ? rsvpSticker || undefined : undefined,
    });
    setRsvpMessage('');
    setRsvpSticker('');
    setRsvpSuccess(true);
    window.setTimeout(() => setRsvpSuccess(false), 3200);
  };

  const handleReplySubmit = (rsvpId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const author = replyAuthor.trim() || `${invitation.groom.nickname} & ${invitation.bride.nickname}`;
    const payload: Omit<RsvpReply, 'id' | 'createdAt'> = {
      authorName: author,
      message: replyText.trim(),
      sticker: replySticker || undefined,
    };
    if (onReplyRsvp) {
      onReplyRsvp(rsvpId, payload);
    } else {
      setLocalReplies((prev) => ({
        ...prev,
        [rsvpId]: [
          ...(prev[rsvpId] ?? []),
          { ...payload, id: `loc-rep-${Date.now()}`, createdAt: new Date().toISOString() },
        ],
      }));
    }
    setReplyText('');
    setReplySticker('');
    setReplyingToId(null);
  };

  const feat = useMemo(() => resolveInvitationFeatures(invitation), [invitation]);

  const scopedRsvps = useMemo(() => {
    const exact = rsvps.filter((r) => r.invitationSlug === invitation.slug);
    return exact.length > 0 ? exact : rsvps.slice(0, 8);
  }, [rsvps, invitation.slug]);

  const displayGuest = useMemo(() => {
    const trimmed = guestName?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : 'Tamu Undangan';
  }, [guestName]);

  const activeFont = useMemo(
    () => KINTSUGI_FONT_OPTIONS.find((f) => f.id === customFontId) ?? KINTSUGI_FONT_OPTIONS[0],
    [customFontId]
  );

  const googleCalUrl = useMemo(() => buildGoogleCalendarUrl(invitation), [invitation]);

  return {
    invitation,
    feat,
    tier,
    displayGuest,
    isCoverOpen,
    isCoverHidden,
    setCoverOpen,
    handleOpenInvitation,
    isPlaying,
    handleToggleMusic,
    customMusicPreset,
    handleChangeMusicPreset,
    isAutoScrolling,
    setIsAutoScrolling,
    prefersReducedMotion,
    countdown,
    copiedId,
    handleCopy,
    shareFeedback,
    handleQuickShare,
    lightboxUrl,
    setLightboxUrl,
    containerRef,
    observerRootRef,
    scopedRsvps,
    rsvpName,
    setRsvpName,
    rsvpStatus,
    setRsvpStatus,
    rsvpCount,
    setRsvpCount,
    rsvpMessage,
    setRsvpMessage,
    rsvpSticker,
    setRsvpSticker,
    rsvpError,
    rsvpSuccess,
    handleRsvpSubmit,
    replyingToId,
    setReplyingToId,
    replyAuthor,
    setReplyAuthor,
    replyText,
    setReplyText,
    replySticker,
    setReplySticker,
    localReplies,
    handleReplySubmit,
    customAccent,
    setCustomAccent,
    customFontId,
    setCustomFontId,
    activeFont,
    showPersonalizer,
    setShowPersonalizer,
    showMusicPicker,
    setShowMusicPicker,
    googleCalUrl,
    downloadIcs: () => downloadIcsCalendar(invitation),
    sameVenue:
      invitation.akad.venue.trim().toLowerCase() ===
        invitation.resepsi.venue.trim().toLowerCase() &&
      invitation.akad.date === invitation.resepsi.date,
    formattedDate: formatIndonesianDate(invitation.akad.date),
  };
}

interface RevealBlockProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  direction?: 'up' | 'left' | 'right' | 'fade';
  reducedMotion: boolean;
  rootRef?: React.RefObject<HTMLDivElement | null>;
  active?: boolean;
}

export const RevealBlock: React.FC<RevealBlockProps> = ({
  children,
  className = '',
  delayMs = 0,
  direction = 'up',
  reducedMotion,
  rootRef,
  active = true,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return;
    }
    if (!active) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            obs.disconnect();
            break;
          }
        }
      },
      {
        root: rootRef?.current ?? null,
        threshold: 0.02,
        rootMargin: '0px 0px 40px 0px',
      }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [reducedMotion, rootRef, active]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const hiddenTransform =
    direction === 'left'
      ? 'translate3d(-20px, 0, 0)'
      : direction === 'right'
        ? 'translate3d(20px, 0, 0)'
        : direction === 'fade'
          ? 'translate3d(0, 0, 0)'
          : 'translate3d(0, 18px, 0)';

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : hiddenTransform,
        transition: `opacity 620ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 680ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
        willChange: visible ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </div>
  );
};

interface ThemeQrTicketCardProps {
  invitation: Invitation;
  guestName: string;
  bg: string;
  outerBg?: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentInk?: string;
  isDark?: boolean;
  label?: string;
  note?: string;
}

export const ThemeQrTicketCard: React.FC<ThemeQrTicketCardProps> = ({
  invitation,
  guestName,
  bg,
  outerBg,
  border,
  text,
  muted,
  accent,
  isDark = false,
  label = 'E-Ticket & QR Check-In',
  note = 'Tunjukkan kode QR ini di meja registrasi tamu untuk proses check-in cepat.',
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const payload = `YC:${invitation.slug}:${guestName}`;
  const matrix = useMemo(() => createQrCodePattern(payload), [payload]);
  const ticketCode = useMemo(() => {
    const cleanSlug = invitation.slug
      .replace(/[^a-z0-9]/gi, '')
      .slice(0, 4)
      .toUpperCase() || 'WED';
    let hash = 0;
    for (let i = 0; i < payload.length; i += 1) {
      hash = (hash * 31 + payload.charCodeAt(i)) % 9999;
    }
    return `YC-${cleanSlug}-${String(hash).padStart(4, '0')}`;
  }, [invitation.slug, payload]);

  const handleCopyCode = async () => {
    await copyTextToClipboard(ticketCode);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const notchBg = outerBg || (isDark ? '#0B0B0D' : '#FAF7F0');

  return (
    <div
      className="relative rounded-2xl border overflow-hidden"
      style={{ backgroundColor: bg, borderColor: border, color: text }}
    >
      {/* Top Pass Section */}
      <div className="p-6 text-center space-y-4">
        <div
          className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.22em]"
          style={{ color: accent }}
        >
          <QrCode className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </div>

        <div className="relative inline-block p-3 rounded-xl border" style={{ borderColor: border, backgroundColor: '#FFFFFF' }}>
          {/* Corner Finder Accents */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 left-1 w-2.5 h-2.5 border-t border-l"
            style={{ borderColor: accent }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 right-1 w-2.5 h-2.5 border-t border-r"
            style={{ borderColor: accent }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-1 w-2.5 h-2.5 border-b border-l"
            style={{ borderColor: accent }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 right-1 w-2.5 h-2.5 border-b border-r"
            style={{ borderColor: accent }}
          />
          <div
            className="grid gap-[1.5px]"
            style={{
              gridTemplateColumns: `repeat(${matrix.length}, minmax(0, 1fr))`,
              width: '132px',
              height: '132px',
            }}
            aria-label={`QR Check-in untuk ${guestName}`}
          >
            {matrix.flatMap((row, rIdx) =>
              row.map((cell, cIdx) => (
                <span
                  key={`${rIdx}-${cIdx}`}
                  className="block rounded-[0.5px]"
                  style={{ backgroundColor: cell ? '#111111' : 'transparent' }}
                />
              ))
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-2">
          <span
            className="font-mono text-[11px] tracking-[0.14em] tabular-nums"
            style={{ color: muted }}
          >
            {ticketCode}
          </span>
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-medium transition-opacity hover:opacity-80 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ borderColor: border, color: accent }}
            aria-label="Salin kode tiket"
          >
            {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copiedCode ? 'Disalin' : 'Salin'}</span>
          </button>
        </div>
      </div>

      {/* Perforated Divider */}
      <div className="relative flex items-center" aria-hidden="true">
        <span
          className="w-4 h-4 rounded-full border -ml-2 shrink-0"
          style={{ backgroundColor: notchBg, borderColor: border }}
        />
        <span
          className="flex-1 border-t border-dashed"
          style={{ borderColor: border }}
        />
        <span
          className="w-4 h-4 rounded-full border -mr-2 shrink-0"
          style={{ backgroundColor: notchBg, borderColor: border }}
        />
      </div>

      {/* Bottom Guest Stub */}
      <div className="px-6 py-5 text-center space-y-2">
        <p className="text-[10px] uppercase tracking-[0.18em]" style={{ color: muted }}>
          Tamu Terdaftar
        </p>
        <p className="font-display text-2xl leading-tight [text-wrap:balance]">{guestName}</p>
        <p className="text-[11px] tabular-nums" style={{ color: muted }}>
          {formatIndonesianDate(invitation.akad.date)} · {invitation.resepsi.venue}
        </p>
        <p className="text-[11px] leading-relaxed max-w-xs mx-auto pt-1" style={{ color: muted }}>
          {note}
        </p>
      </div>
    </div>
  );
};

interface ThemeLiveStreamCardProps {
  invitation: Invitation;
  bg: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentInk: string;
}

export const ThemeLiveStreamCard: React.FC<ThemeLiveStreamCardProps> = ({
  invitation,
  bg,
  border,
  text,
  muted,
  accent,
  accentInk,
}) => {
  const feat = resolveInvitationFeatures(invitation);
  const liveUrl = invitation.liveStreamUrl?.trim() || '';
  const liveEmbedUrl = liveUrl ? getVideoEmbedUrl(liveUrl) : null;
  const videoUrl = feat.preweddingVideoUrl?.trim() || '';
  const videoEmbedUrl = videoUrl ? getVideoEmbedUrl(videoUrl) : null;

  const showLiveBlock = feat.showLiveStream || (!videoUrl && invitation.features?.showLiveStream !== false);
  const showVideoBlock = Boolean(videoUrl) && feat.showPreweddingVideo !== false;

  if (!showLiveBlock && !showVideoBlock) return null;

  return (
    <div
      className="rounded-2xl border p-5 @lg:p-6 space-y-5"
      style={{ backgroundColor: bg, borderColor: border, color: text }}
    >
      {showLiveBlock && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <Video className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <p className="text-[11px] uppercase tracking-[0.2em] truncate font-semibold" style={{ color: accent }}>
                {feat.liveStreamLabel || 'Live Streaming Acara'}
              </p>
            </div>
            <span className="text-[11px] whitespace-nowrap" style={{ color: muted }}>
              {liveEmbedUrl ? 'Siap Diputar' : 'Siaran Daring'}
            </span>
          </div>

          {liveEmbedUrl ? (
            <div className="aspect-video w-full rounded-xl overflow-hidden border" style={{ borderColor: border }}>
              <iframe
                src={liveEmbedUrl}
                title="Live Streaming Pernikahan"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div
              className="rounded-xl border border-dashed p-4 space-y-1.5 text-center"
              style={{ borderColor: border }}
            >
              <p className="text-xs font-medium tabular-nums" style={{ color: text }}>
                {formatIndonesianDate(invitation.akad.date)} · Pukul {invitation.akad.startTime} WIB
              </p>
              <p className="text-xs leading-relaxed max-w-sm mx-auto" style={{ color: muted }}>
                Bagi keluarga dan sahabat yang berhalangan hadir langsung, momen sakral dapat disaksikan melalui siaran langsung acara.
              </p>
            </div>
          )}

          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 min-h-[42px] rounded-xl text-xs font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ backgroundColor: accent, color: accentInk }}
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Buka Tautan Live Streaming</span>
            </a>
          )}
        </div>
      )}

      {showVideoBlock && (
        <div
          className={`space-y-3 ${showLiveBlock ? 'pt-4 border-t' : ''}`}
          style={{ borderColor: border }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Play className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
              <p className="text-[11px] uppercase tracking-[0.18em] truncate font-semibold" style={{ color: accent }}>
                {feat.preweddingVideoLabel || 'Video Pre-wedding'}
              </p>
            </div>
            <span className="text-[11px] whitespace-nowrap" style={{ color: muted }}>
              {videoEmbedUrl ? 'HD Video' : 'Tautan Video'}
            </span>
          </div>

          {videoEmbedUrl && (
            <div className="aspect-video w-full rounded-xl overflow-hidden border" style={{ borderColor: border }}>
              <iframe
                src={videoEmbedUrl}
                title={feat.preweddingVideoLabel || 'Video Pre-wedding'}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 min-h-[40px] rounded-xl border text-xs font-medium transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ borderColor: border, color: text }}
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
            <span>Tonton {feat.preweddingVideoLabel || 'Video Pre-wedding'}</span>
          </a>
        </div>
      )}
    </div>
  );
};

interface ThemeShareFooterButtonProps {
  engine: ReturnType<typeof useInvitationEngine>;
  bg: string;
  border: string;
  text: string;
  accent: string;
}

export const ThemeShareFooterButton: React.FC<ThemeShareFooterButtonProps> = ({
  engine,
  bg,
  border,
  text,
  accent,
}) => {
  const { feat, shareFeedback, handleQuickShare } = engine;
  if (!feat.showShareButton) return null;

  return (
    <button
      type="button"
      onClick={() => void handleQuickShare()}
      className="inline-flex items-center justify-center gap-2 px-5 min-h-[40px] rounded-full border text-xs font-semibold tracking-wide cursor-pointer transition-all hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{
        backgroundColor: bg,
        borderColor: shareFeedback ? accent : border,
        color: shareFeedback ? accent : text,
        outlineColor: accent,
      }}
    >
      {shareFeedback ? (
        <Check className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
      ) : (
        <Share2 className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
      )}
      <span>{shareFeedback || feat.shareButtonLabel}</span>
    </button>
  );
};

interface ThemeEmbeddedMapProps {
  mapsUrl?: string;
  venue: string;
  address: string;
  border: string;
  darkMode?: boolean;
}

export const ThemeEmbeddedMap: React.FC<ThemeEmbeddedMapProps> = ({
  mapsUrl,
  venue,
  address,
  border,
  darkMode = false,
}) => {
  const src = useMemo(
    () => getGoogleMapsEmbedUrl(mapsUrl, venue, address),
    [mapsUrl, venue, address]
  );

  return (
    <div
      className="w-full h-52 sm:h-60 rounded-xl overflow-hidden border"
      style={{ borderColor: border, backgroundColor: darkMode ? '#141418' : '#E5E7EB' }}
    >
      <iframe
        src={src}
        title={`Peta lokasi ${venue}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="w-full h-full border-0"
        style={
          darkMode
            ? { filter: 'invert(0.92) hue-rotate(180deg) contrast(0.92) saturate(0.6) brightness(0.95)' }
            : undefined
        }
      />
    </div>
  );
};

interface ThemeRsvpCardProps {
  engine: ReturnType<typeof useInvitationEngine>;
  allowRepliesAndStickers: boolean;
  surfaceBg: string;
  altBg: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentInk: string;
  headingClass?: string;
}

export const ThemeRsvpSection: React.FC<ThemeRsvpCardProps> = ({
  engine,
  allowRepliesAndStickers,
  surfaceBg,
  altBg,
  border,
  text,
  muted,
  accent,
  accentInk,
  headingClass = 'font-display text-3xl sm:text-4xl',
}) => {
  const {
    feat,
    scopedRsvps,
    rsvpName,
    setRsvpName,
    rsvpStatus,
    setRsvpStatus,
    rsvpCount,
    setRsvpCount,
    rsvpMessage,
    setRsvpMessage,
    rsvpSticker,
    setRsvpSticker,
    rsvpError,
    rsvpSuccess,
    handleRsvpSubmit,
    replyingToId,
    setReplyingToId,
    replyAuthor,
    setReplyAuthor,
    replyText,
    setReplyText,
    replySticker,
    setReplySticker,
    localReplies,
    handleReplySubmit,
  } = engine;

  if (!feat.showRsvp) return null;

  const isDarkSurface =
    /^#([0-2]|3[0-5])/i.test(surfaceBg.trim()) ||
    /^rgba?\(\s*([0-5]?\d)\s*,/i.test(surfaceBg.trim());
  const optionStyle: React.CSSProperties = {
    backgroundColor: isDarkSurface ? '#18181D' : '#FFFFFF',
    color: isDarkSurface ? '#F5F1E8' : '#111111',
  };

  const attendingCount = scopedRsvps.filter((r) => r.status === 'Hadir').length;
  const unsureCount = scopedRsvps.filter((r) => r.status === 'Masih Ragu').length;
  const declineCount = scopedRsvps.filter((r) => r.status === 'Tidak Hadir').length;

  return (
    <section id="preview-rsvp-section" className="space-y-6">
      <div className="text-center space-y-1.5">
        <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: accent }}>
          {feat.rsvpSubtitle}
        </p>
        <h2 className={`${headingClass} [text-wrap:balance]`} style={{ color: text }}>
          {feat.rsvpHeading}
        </h2>
      </div>

      {/* Attendance Summary Strip */}
      <div
        className="grid grid-cols-3 divide-x rounded-xl border py-3 text-center"
        style={{ backgroundColor: surfaceBg, borderColor: border, color: text }}
      >
        <div className="px-2" style={{ borderColor: border }}>
          <p className="font-display text-2xl leading-none tabular-nums" style={{ color: accent }}>
            {attendingCount}
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.14em]" style={{ color: muted }}>
            Hadir
          </p>
        </div>
        <div className="px-2" style={{ borderColor: border }}>
          <p className="font-display text-2xl leading-none tabular-nums">{unsureCount}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.14em]" style={{ color: muted }}>
            Ragu
          </p>
        </div>
        <div className="px-2" style={{ borderColor: border }}>
          <p className="font-display text-2xl leading-none tabular-nums">{declineCount}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.14em]" style={{ color: muted }}>
            Absen
          </p>
        </div>
      </div>

      <form
        onSubmit={handleRsvpSubmit}
        className="rounded-2xl border p-4 @lg:p-6 space-y-4"
        style={{ backgroundColor: surfaceBg, borderColor: border, color: text }}
      >
        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: muted }}>
            Nama Tamu *
          </label>
          <input
            type="text"
            value={rsvpName}
            onChange={(e) => setRsvpName(e.target.value)}
            placeholder="Masukkan nama lengkap Anda"
            className="w-full px-3.5 min-h-[42px] rounded-xl border text-sm bg-transparent focus-visible:outline-2 focus-visible:outline-offset-0"
            style={{ borderColor: border, color: text, outlineColor: accent }}
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5 @lg:gap-2">
          {(['Hadir', 'Masih Ragu', 'Tidak Hadir'] as AttendanceStatus[]).map((st) => {
            const active = rsvpStatus === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setRsvpStatus(st)}
                className="min-h-[40px] px-1 @lg:px-2 rounded-xl border text-[10.5px] @lg:text-xs leading-tight font-medium text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1"
                style={{
                  backgroundColor: active ? accent : altBg,
                  borderColor: active ? accent : border,
                  color: active ? accentInk : text,
                  outlineColor: accent,
                }}
              >
                {st}
              </button>
            );
          })}
        </div>

        {rsvpStatus !== 'Tidak Hadir' && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium" style={{ color: muted }}>
              Jumlah Tamu Hadir
            </span>
            <select
              value={rsvpCount}
              onChange={(e) => setRsvpCount(Number(e.target.value))}
              className="px-3 min-h-[38px] rounded-lg border text-xs tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{ borderColor: border, color: text, backgroundColor: surfaceBg, outlineColor: accent }}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n} style={optionStyle}>
                  {n} Orang
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-medium" style={{ color: muted }}>
            Doa &amp; Ucapan
          </label>
          <textarea
            rows={3}
            value={rsvpMessage}
            onChange={(e) => setRsvpMessage(e.target.value)}
            placeholder="Tulis ucapan dan doa terbaik untuk kedua mempelai..."
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent resize-none focus-visible:outline-2 focus-visible:outline-offset-0"
            style={{ borderColor: border, color: text, outlineColor: accent }}
          />
        </div>

        {allowRepliesAndStickers && feat.allowWishStickers && feat.wishStickers.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-[11px]" style={{ color: muted }}>
              Tambah Stiker Ucapan (Opsional)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {feat.wishStickers.map((stk) => {
                const selected = rsvpSticker === stk;
                return (
                  <button
                    key={stk}
                    type="button"
                    onClick={() => setRsvpSticker(selected ? '' : stk)}
                    className="min-w-[40px] min-h-[40px] px-2 rounded-lg border text-base cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-offset-1"
                    style={{
                      borderColor: selected ? accent : border,
                      backgroundColor: selected ? altBg : 'transparent',
                      transform: selected ? 'scale(1.06)' : 'scale(1)',
                      outlineColor: accent,
                    }}
                    aria-label={`Pilih stiker ${stk}`}
                  >
                    {stk}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {rsvpError && (
          <p className="text-xs text-rose-500 font-medium">{rsvpError}</p>
        )}
        {rsvpSuccess && (
          <p className="text-xs font-medium" style={{ color: accent }}>
            Terima kasih! Konfirmasi kehadiran &amp; ucapan Anda telah tercatat.
          </p>
        )}

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl text-xs font-semibold tracking-wide cursor-pointer transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ backgroundColor: accent, color: accentInk, outlineColor: accent }}
        >
          <Send className="w-3.5 h-3.5 shrink-0" />
          <span>{feat.rsvpButtonLabel}</span>
        </button>
      </form>

      {/* Wishes Feed */}
      <div className="space-y-3">
        {scopedRsvps.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-6 text-center space-y-1"
            style={{ backgroundColor: surfaceBg, borderColor: border, color: muted }}
          >
            <p className="text-xs font-medium" style={{ color: text }}>
              Belum ada ucapan
            </p>
            <p className="text-[11px]">
              Jadilah tamu pertama yang mengirimkan doa terbaik untuk kedua mempelai.
            </p>
          </div>
        ) : (
          scopedRsvps.map((item) => {
            const mergedReplies = [
              ...(item.replies ?? []),
              ...(localReplies[item.id] ?? []),
            ];
            return (
              <article
                key={item.id}
                className="rounded-2xl border p-4 space-y-2.5"
                style={{ backgroundColor: surfaceBg, borderColor: border, color: text }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-semibold">{item.guestName}</p>
                      {allowRepliesAndStickers && item.sticker && (
                        <span className="text-base leading-none">{item.sticker}</span>
                      )}
                    </div>
                    <p className="text-[11px] tabular-nums" style={{ color: muted }}>
                      {item.status}
                      {item.status !== 'Tidak Hadir' && item.guestCount > 0
                        ? ` · ${item.guestCount} Tamu`
                        : ''}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed" style={{ color: text }}>
                  {item.message}
                </p>

                {allowRepliesAndStickers && mergedReplies.length > 0 && (
                  <div className="ml-2 sm:ml-4 space-y-1.5">
                    {mergedReplies.map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-xl border px-3 py-2 text-xs space-y-0.5"
                        style={{ backgroundColor: altBg, borderColor: border }}
                      >
                        <p className="font-semibold text-[11px]" style={{ color: accent }}>
                          {rep.authorName} {rep.sticker || ''}
                        </p>
                        <p style={{ color: text }}>{rep.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {allowRepliesAndStickers && feat.allowWishReply && (
                  <div>
                    {replyingToId !== item.id ? (
                      <button
                        type="button"
                        onClick={() => setReplyingToId(item.id)}
                        className="inline-flex items-center gap-1 min-h-[32px] text-[11px] font-medium cursor-pointer hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                        style={{ color: accent, outlineColor: accent }}
                      >
                        <MessageSquare className="w-3 h-3 shrink-0" />
                        <span>{feat.replyButtonLabel}</span>
                      </button>
                    ) : (
                      <form
                        onSubmit={(e) => handleReplySubmit(item.id, e)}
                        className="mt-2 p-3 rounded-xl border space-y-2"
                        style={{ backgroundColor: altBg, borderColor: border }}
                      >
                        <input
                          type="text"
                          value={replyAuthor}
                          onChange={(e) => setReplyAuthor(e.target.value)}
                          placeholder="Nama Anda"
                          className="w-full px-2.5 min-h-[36px] rounded-lg border text-xs bg-transparent focus-visible:outline-2 focus-visible:outline-offset-0"
                          style={{ borderColor: border, color: text, outlineColor: accent }}
                        />
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Tulis balasan ucapan..."
                          className="w-full px-2.5 min-h-[36px] rounded-lg border text-xs bg-transparent focus-visible:outline-2 focus-visible:outline-offset-0"
                          style={{ borderColor: border, color: text, outlineColor: accent }}
                        />
                        {feat.allowWishStickers && feat.wishStickers.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {feat.wishStickers.slice(0, 6).map((stk) => (
                              <button
                                key={stk}
                                type="button"
                                onClick={() => setReplySticker(replySticker === stk ? '' : stk)}
                                className="min-w-[32px] min-h-[32px] px-1.5 rounded border text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1"
                                style={{
                                  borderColor: replySticker === stk ? accent : border,
                                  opacity: replySticker === stk ? 1 : 0.72,
                                  outlineColor: accent,
                                }}
                              >
                                {stk}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="submit"
                            className="px-3 min-h-[34px] rounded-lg text-[11px] font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1"
                            style={{ backgroundColor: accent, color: accentInk, outlineColor: accent }}
                          >
                            Kirim Balasan
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyingToId(null)}
                            className="px-2 min-h-[34px] text-[11px] cursor-pointer"
                            style={{ color: muted }}
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};

interface ThemeFloatingDockProps {
  engine: ReturnType<typeof useInvitationEngine>;
  embedded?: boolean;
  isDark?: boolean;
  surfaceBg: string;
  border: string;
  text: string;
  accent: string;
  accentInk: string;
  kintsugiAccentPresets?: Array<{ label: string; hex: string }>;
}

export const ThemeFloatingDock: React.FC<ThemeFloatingDockProps> = ({
  engine,
  embedded = false,
  isDark = false,
  surfaceBg,
  border,
  text,
  accent,
  accentInk,
  kintsugiAccentPresets = KINTSUGI_ACCENT_PRESETS_IVORY,
}) => {
  const {
    tier,
    feat,
    isCoverOpen,
    isAutoScrolling,
    setIsAutoScrolling,
    shareFeedback,
    handleQuickShare,
    isPlaying,
    handleToggleMusic,
    invitation,
    lightboxUrl,
    setLightboxUrl,
    showPersonalizer,
    setShowPersonalizer,
    showMusicPicker,
    setShowMusicPicker,
    customAccent,
    setCustomAccent,
    customFontId,
    setCustomFontId,
    customMusicPreset,
    handleChangeMusicPreset,
  } = engine;

  const pillBg = isDark ? 'rgba(18, 18, 22, 0.92)' : 'rgba(255, 253, 249, 0.94)';
  const optionStyle: React.CSSProperties = {
    backgroundColor: isDark ? '#18181D' : '#FFFFFF',
    color: isDark ? '#F5F1E8' : '#111111',
  };

  return (
    <>
      {/* Kintsugi Live Personalizer Drawer (Custom Color, Font, Music) */}
      {tier === 'kintsugi' && isCoverOpen && showPersonalizer && (
        <div
          className={`${
            embedded ? 'absolute bottom-16 right-3 left-3' : 'fixed bottom-20 right-5 w-[320px] max-w-[calc(100vw-2.5rem)]'
          } z-40 rounded-2xl border p-4 shadow-xl backdrop-blur-md space-y-3.5 animate-scale-in`}
          style={{ backgroundColor: surfaceBg, borderColor: border, color: text }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: accent }}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              Kustomisasi Gaya Kintsugi
            </span>
            <button
              type="button"
              onClick={() => setShowPersonalizer(false)}
              className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg opacity-75 hover:opacity-100 cursor-pointer focus-visible:outline-2"
              style={{ outlineColor: accent }}
              aria-label="Tutup panel kustomisasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Custom Accent */}
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium opacity-80">
              <Palette className="w-3 h-3" />
              Warna Aksen
            </p>
            <div className="flex flex-wrap gap-1.5">
              {kintsugiAccentPresets.map((preset) => {
                const active = customAccent.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setCustomAccent(preset.hex)}
                    className="inline-flex items-center gap-1.5 px-2.5 min-h-[32px] rounded-lg border text-[11px] cursor-pointer focus-visible:outline-2"
                    style={{
                      borderColor: active ? preset.hex : border,
                      backgroundColor: active ? `${preset.hex}18` : 'transparent',
                      outlineColor: preset.hex,
                    }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: preset.hex }}
                    />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Font Style */}
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium opacity-80">
              <Type className="w-3 h-3" />
              Gaya Tipografi
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {KINTSUGI_FONT_OPTIONS.map((f) => {
                const active = customFontId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCustomFontId(f.id)}
                    className="px-2.5 min-h-[36px] rounded-lg border text-[11px] text-left cursor-pointer focus-visible:outline-2"
                    style={{
                      borderColor: active ? accent : border,
                      backgroundColor: active ? accent : 'transparent',
                      color: active ? accentInk : text,
                      fontFamily: f.displayFont,
                      outlineColor: accent,
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Music */}
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium opacity-80">
              <Music className="w-3 h-3" />
              Musik Latar
            </p>
            <select
              value={customMusicPreset}
              onChange={(e) => handleChangeMusicPreset(e.target.value as MusicPresetId)}
              className="w-full px-2.5 min-h-[38px] rounded-lg border text-xs cursor-pointer focus-visible:outline-2"
              style={{ borderColor: border, color: text, backgroundColor: surfaceBg, outlineColor: accent }}
            >
              {MUSIC_PRESETS.map((m) => (
                <option key={m.id} value={m.id} style={optionStyle}>
                  {m.title} ({m.mood})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Dalkom Custom Music Picker Drawer */}
      {tier === 'dalkom' && feat.showMusic && isCoverOpen && showMusicPicker && (
        <div
          className={`${
            embedded ? 'absolute bottom-16 right-3 left-3' : 'fixed bottom-20 right-5 w-[300px] max-w-[calc(100vw-2.5rem)]'
          } z-40 rounded-2xl border p-4 shadow-xl backdrop-blur-md space-y-2.5 animate-scale-in`}
          style={{ backgroundColor: surfaceBg, borderColor: border, color: text }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: accent }}>
              <Music className="w-3.5 h-3.5 shrink-0" />
              Pilih Musik Latar
            </span>
            <button
              type="button"
              onClick={() => setShowMusicPicker(false)}
              className="min-w-[30px] min-h-[30px] inline-flex items-center justify-center rounded-lg opacity-75 hover:opacity-100 cursor-pointer focus-visible:outline-2"
              style={{ outlineColor: accent }}
              aria-label="Tutup pemilih musik"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <select
            value={customMusicPreset}
            onChange={(e) => handleChangeMusicPreset(e.target.value as MusicPresetId)}
            className="w-full px-2.5 min-h-[38px] rounded-lg border text-xs cursor-pointer focus-visible:outline-2"
            style={{ borderColor: border, color: text, backgroundColor: surfaceBg, outlineColor: accent }}
          >
            {MUSIC_PRESETS.map((m) => (
              <option key={m.id} value={m.id} style={optionStyle}>
                {m.title} ({m.mood})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Floating Controls */}
      <div
        className={`${
          embedded ? 'absolute bottom-5 right-3' : 'fixed bottom-5 right-5'
        } z-30 flex items-center gap-1.5`}
      >
        {tier === 'kintsugi' && isCoverOpen && (
          <button
            type="button"
            onClick={() => setShowPersonalizer((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 min-w-[38px] min-h-[38px] px-2.5 sm:px-3 rounded-full border shadow-md backdrop-blur-md transition-transform duration-200 hover:scale-105 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: showPersonalizer ? accent : pillBg,
              borderColor: showPersonalizer ? accent : border,
              color: showPersonalizer ? accentInk : text,
              outlineColor: accent,
            }}
            aria-label="Kustomisasi warna, font, dan musik"
            title="Kustomisasi Warna, Font & Musik"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            {!embedded && <span className="text-xs font-medium pr-0.5">Gaya</span>}
          </button>
        )}

        {tier === 'dalkom' && feat.showMusic && isCoverOpen && (
          <button
            type="button"
            onClick={() => setShowMusicPicker((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 min-w-[38px] min-h-[38px] px-2.5 sm:px-3 rounded-full border shadow-md backdrop-blur-md transition-transform duration-200 hover:scale-105 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: showMusicPicker ? accent : pillBg,
              borderColor: showMusicPicker ? accent : border,
              color: showMusicPicker ? accentInk : text,
              outlineColor: accent,
            }}
            aria-label="Pilih musik latar custom"
            title="Musik Latar Custom"
          >
            <ListMusic className="w-3.5 h-3.5 shrink-0" />
            {!embedded && <span className="text-xs font-medium pr-0.5">Lagu</span>}
          </button>
        )}

        {tier !== 'sora' && feat.enableAutoScroll && isCoverOpen && (
          <button
            type="button"
            onClick={() => setIsAutoScrolling((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 min-w-[38px] min-h-[38px] px-2.5 sm:px-3 rounded-full border shadow-md backdrop-blur-md transition-transform duration-200 hover:scale-105 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: isAutoScrolling ? accent : pillBg,
              borderColor: isAutoScrolling ? accent : border,
              color: isAutoScrolling ? accentInk : text,
              outlineColor: accent,
            }}
            aria-label={isAutoScrolling ? 'Hentikan auto scroll' : feat.autoScrollLabel}
            title={feat.autoScrollLabel}
          >
            {isAutoScrolling ? <Pause className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
            {!embedded && (
              <span className="text-xs font-medium pr-0.5">
                {isAutoScrolling ? 'Stop' : feat.autoScrollLabel}
              </span>
            )}
          </button>
        )}

        {feat.showShareButton && isCoverOpen && (
          <button
            type="button"
            onClick={() => void handleQuickShare()}
            className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] px-2.5 sm:px-3 rounded-full border shadow-md backdrop-blur-md transition-transform duration-200 hover:scale-105 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: pillBg,
              borderColor: shareFeedback ? accent : border,
              color: text,
              outlineColor: accent,
            }}
            aria-label={feat.shareButtonLabel}
            title={feat.shareButtonLabel}
          >
            {shareFeedback ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Share2 className="w-3.5 h-3.5 shrink-0" />}
            {!embedded && (
              <span className="text-xs font-medium pr-0.5">
                {shareFeedback || 'Bagikan'}
              </span>
            )}
          </button>
        )}

        {feat.showMusic && (
          <button
            type="button"
            onClick={handleToggleMusic}
            className="inline-flex items-center justify-center gap-2 min-w-[40px] min-h-[40px] px-3 rounded-full border shadow-md backdrop-blur-md transition-transform duration-200 hover:scale-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: pillBg,
              borderColor: isPlaying ? accent : border,
              color: text,
              outlineColor: accent,
            }}
            aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
            title={invitation.music.title}
          >
            <span className={isPlaying ? 'animate-spin-slow inline-flex' : 'inline-flex'}>
              {isPlaying ? <Pause className="w-3.5 h-3.5 shrink-0" /> : <Play className="w-3.5 h-3.5 shrink-0" />}
            </span>
            {!embedded && (
              <span className="text-xs font-medium pr-0.5">
                {isPlaying ? 'Jeda' : feat.musicLabel}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Gallery Lightbox */}
      {lightboxUrl && (
        <div
          className={`${
            embedded ? 'absolute' : 'fixed'
          } inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in`}
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
            aria-label="Tutup foto"
          >
            <X className="w-5 h-5" />
          </button>
          <ResilientImage
            src={lightboxUrl}
            alt="Foto galeri diperbesar"
            className="max-h-[82vh] max-w-full rounded-xl object-contain animate-scale-in"
          />
        </div>
      )}
    </>
  );
};

export {
  buildGoogleCalendarUrl,
  formatIndonesianDate,
  Check,
  Copy,
  Gift,
  Heart,
  MapPin,
};
