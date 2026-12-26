import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Heart,
  Instagram,
  MailOpen,
  MapPin,
  Pause,
  Play,
  QrCode,
  Send,
  Video,
  X,
} from 'lucide-react';
import { audioEngine } from '../lib/audio';
import { resolveThemeStationery } from '../lib/themeStationery';
import {
  buildGoogleCalendarUrl,
  copyTextToClipboard,
  createQrCodePattern,
  downloadIcsCalendar,
  formatIndonesianDate,
  formatShortDate,
} from '../lib/storage';
import type { AttendanceStatus, CanvasSectionId, Invitation, RsvpEntry, SectionDesignOverride, ThemeTemplate } from '../types';
import { CanvasElementsOverlay, getBlockTransformStyle, resolveBodySectionOrder } from './CanvasElementRenderer';
import {
  ADAT_CULTURAL_META,
  AdatCardArchCap,
  AdatCornerFrame,
  AdatFullPageBackdrop,
  AdatHeroBand,
  AdatOrnamentLayer,
  AdatSectionDivider,
  AdatSectionHeaderBadge,
  AdatTumpalBand,
  getAdatStageConfig,
  getRegionalPatternCss,
  resolveAdatRegion,
} from './AdatOrnamentLayer';
import {
  Adat3DCoverDoors,
  Adat3DFlipDigit,
  Adat3DScrollStage,
  Adat3DTiltStage,
} from './Adat3DMotion';
import { AdatThreeScene } from './AdatThreeScene';
import { LuxuryAmbientLayer } from './LuxuryAmbientLayer';
import { ResilientImage } from './ResilientImage';
import { renderOrnamentSvg, ThemeArtwork } from './ThemeArtwork';
import { ScrollReveal } from './ScrollReveal';

interface InvitationViewProps {
  invitation: Invitation;
  theme: ThemeTemplate;
  guestName: string;
  rsvps: RsvpEntry[];
  onSubmitRsvp: (entry: Omit<RsvpEntry, 'id' | 'createdAt'>) => void;
  embedded?: boolean;
  externalCoverOpen?: boolean;
  onCoverOpenChange?: (open: boolean) => void;
  externalPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  onNavigateHome?: () => void;
  focusSectionId?: CanvasSectionId | null;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function getCountdown(dateStr: string, startTime: string): CountdownParts {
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

interface OrnamentalDividerProps {
  accentColor: string;
  rootRef?: React.RefObject<HTMLDivElement | null>;
  active: boolean;
  className?: string;
}

const OrnamentalDivider: React.FC<OrnamentalDividerProps> = ({
  accentColor,
  rootRef,
  active,
  className = '',
}) => (
  <ScrollReveal
    variant="line-expand"
    duration={900}
    rootRef={rootRef}
    active={active}
    className={`flex items-center justify-center gap-3 ${className}`}
  >
    <span
      className="h-px w-12 sm:w-16 opacity-60"
      style={{
        background: `linear-gradient(to right, transparent, ${accentColor})`,
      }}
      aria-hidden="true"
    />
    <span
      className="w-2 h-2 rotate-45 inline-block animate-diamond-pulse"
      style={{ backgroundColor: accentColor }}
      aria-hidden="true"
    />
    <span
      className="h-px w-12 sm:w-16 opacity-60"
      style={{
        background: `linear-gradient(to left, transparent, ${accentColor})`,
      }}
      aria-hidden="true"
    />
  </ScrollReveal>
);

export const InvitationView: React.FC<InvitationViewProps> = ({
  invitation,
  theme,
  guestName,
  rsvps,
  onSubmitRsvp,
  embedded = false,
  externalCoverOpen,
  onCoverOpenChange,
  externalPlaying,
  onPlayingChange,
  scrollContainerRef,
  onNavigateHome,
  focusSectionId,
}) => {
  const [internalCoverOpen, setInternalCoverOpen] = useState(false);
  const [internalPlaying, setInternalPlaying] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroScrollY, setHeroScrollY] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    getCountdown(invitation.akad.date, invitation.akad.startTime)
  );

  // RSVP form state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpStatus, setRsvpStatus] = useState<AttendanceStatus>('Hadir');
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpError, setRsvpError] = useState('');
  const [rsvpSuccess, setRsvpSuccess] = useState(false);

  const localScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const containerRef = scrollContainerRef ?? localScrollRef;
  // IntersectionObserver root is only passed in embedded mode (nested scroller)
  const observerRootRef = embedded ? containerRef : undefined;

  const isCoverOpen = externalCoverOpen !== undefined ? externalCoverOpen : internalCoverOpen;
  const isPlaying = externalPlaying !== undefined ? externalPlaying : internalPlaying;

  const setCoverOpen = (open: boolean) => {
    setInternalCoverOpen(open);
    onCoverOpenChange?.(open);
  };

  const setPlaying = (playing: boolean) => {
    setInternalPlaying(playing);
    onPlayingChange?.(playing);
  };

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setPrefersReducedMotion(media.matches);
    const handler = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    media.addEventListener?.('change', handler);
    return () => media.removeEventListener?.('change', handler);
  }, []);

  // Scroll-linked reading progress & hero parallax (throttled via requestAnimationFrame)
  useEffect(() => {
    let rafId: number | null = null;
    const scroller = embedded ? containerRef.current : null;

    const updateScrollMetrics = () => {
      rafId = null;
      if (embedded && scroller) {
        const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
        const top = scroller.scrollTop;
        const nextProgress = Math.min(1, Math.max(0, top / maxScroll));
        scrollProgressRef.current = nextProgress;
        setScrollProgress(nextProgress);
        setHeroScrollY(Math.min(top, 600));
      } else {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const top = window.scrollY || document.documentElement.scrollTop;
        const nextProgress = Math.min(1, Math.max(0, top / maxScroll));
        scrollProgressRef.current = nextProgress;
        setScrollProgress(nextProgress);
        setHeroScrollY(Math.min(top, 900));
      }
    };

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollMetrics);
      }
    };

    const target: EventTarget = embedded && scroller ? scroller : window;
    target.addEventListener('scroll', handleScroll, { passive: true });
    updateScrollMetrics();

    return () => {
      target.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [embedded, containerRef, isCoverOpen, invitation.slug]);

  useEffect(() => {
    if (guestName && guestName !== 'Tamu Undangan') {
      setRsvpName(guestName);
    }
  }, [guestName]);

  useEffect(() => {
    setCountdown(getCountdown(invitation.akad.date, invitation.akad.startTime));
    const timer = window.setInterval(() => {
      setCountdown(getCountdown(invitation.akad.date, invitation.akad.startTime));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [invitation.akad.date, invitation.akad.startTime]);

  useEffect(() => {
    return () => {
      if (!embedded) {
        audioEngine.stop();
      }
    };
  }, [embedded]);

  useEffect(() => {
    if (!focusSectionId || focusSectionId === 'cover' || !isCoverOpen) return;
    const domId = `inv-sec-${focusSectionId}`;
    const scroller = embedded ? containerRef.current : null;
    if (embedded && scroller) {
      const targetEl = scroller.querySelector(`#${domId}`);
      if (targetEl instanceof HTMLElement) {
        scroller.scrollTo({ top: Math.max(0, targetEl.offsetTop - 12), behavior: 'smooth' });
      }
    } else {
      document.getElementById(domId)?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [focusSectionId, isCoverOpen, embedded, containerRef]);

  const p = theme.palette;
  const stationery = resolveThemeStationery(theme);
  const customDesign = theme.customDesign ?? {};
  const customElements = customDesign.canvasElements ?? [];
  const sec = (id: CanvasSectionId): SectionDesignOverride => customDesign.sections?.[id] ?? {};
  const secBgStyle = (id: CanvasSectionId, fallbackBg?: string): React.CSSProperties => {
    const s = sec(id);
    return {
      ...(s.bgColor ? { backgroundColor: s.bgColor } : fallbackBg ? { backgroundColor: fallbackBg } : {}),
      ...(s.textColor ? { color: s.textColor } : {}),
      borderColor: s.cardBorderColor ?? p.border,
    };
  };
  const renderSecBgImg = (id: CanvasSectionId) => {
    const s = sec(id);
    if (!s.bgImageUrl?.trim()) return null;
    return (
      <img
        src={s.bgImageUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
        style={{ opacity: s.bgOpacity ?? 0.35 }}
      />
    );
  };
  const secCover = sec('cover');
  const secHero = sec('hero');
  const secQuote = sec('quote');
  const secCouple = sec('couple');
  const secCountdown = sec('countdown');
  const secEvents = sec('events');
  const secGallery = sec('gallery');
  const secGift = sec('gift');
  const secRsvp = sec('rsvp');
  const secFooter = sec('footer');
  const blkStyle = (s: SectionDesignOverride, id: string): React.CSSProperties =>
    getBlockTransformStyle(s.blocks?.[id]);
  const blkHidden = (s: SectionDesignOverride, id: string): boolean =>
    Boolean(s.blocks?.[id]?.hidden);
  const bodyOrder = resolveBodySectionOrder(customDesign.sectionOrder);

  const adatRegion = resolveAdatRegion(theme);
  const adatMeta = adatRegion ? ADAT_CULTURAL_META[adatRegion] : undefined;
  const adatStage = adatRegion ? getAdatStageConfig(adatRegion) : undefined;
  const adatCardPattern = adatRegion
    ? getRegionalPatternCss(adatRegion, p.accent, p.isDark, 'subtle')
    : undefined;
  const displayGuest = guestName.trim() || 'Tamu Undangan';

  const qrPattern = useMemo(
    () => createQrCodePattern(`${invitation.slug}:${displayGuest}`),
    [invitation.slug, displayGuest]
  );

  const invitationRsvps = useMemo(
    () =>
      rsvps
        .filter((r) => r.invitationSlug === invitation.slug)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [rsvps, invitation.slug]
  );

  const attendingCount = useMemo(
    () =>
      invitationRsvps
        .filter((r) => r.status === 'Hadir')
        .reduce((acc, item) => acc + item.guestCount, 0),
    [invitationRsvps]
  );

  const handleOpenInvitation = () => {
    setCoverOpen(true);
    const started = audioEngine.start(invitation.music.preset, invitation.music.customUrl);
    if (started) {
      setPlaying(true);
    }
  };

  const handleToggleMusic = () => {
    if (isPlaying) {
      audioEngine.stop();
      setPlaying(false);
    } else {
      const started = audioEngine.start(invitation.music.preset, invitation.music.customUrl);
      setPlaying(started);
    }
  };

  const handleCopy = async (id: string, value: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    }
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpError('');
    setRsvpSuccess(false);

    if (!rsvpName.trim()) {
      setRsvpError('Mohon isi nama lengkap Anda.');
      return;
    }
    if (!rsvpMessage.trim()) {
      setRsvpError('Mohon tulis ucapan atau doa terbaik untuk mempelai.');
      return;
    }

    onSubmitRsvp({
      invitationSlug: invitation.slug,
      guestName: rsvpName.trim(),
      status: rsvpStatus,
      guestCount: rsvpStatus === 'Hadir' ? Math.max(1, Math.min(5, rsvpCount)) : 0,
      message: rsvpMessage.trim(),
    });

    setRsvpMessage('');
    setRsvpSuccess(true);
    window.setTimeout(() => setRsvpSuccess(false), 3500);
  };

  const handleScrollDownFromHero = () => {
    const targetId = 'inv-sec-quote';
    const scroller = embedded ? containerRef.current : null;
    if (embedded && scroller) {
      const el = scroller.querySelector(`#${targetId}`);
      if (el instanceof HTMLElement) {
        scroller.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
      }
    } else {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const rootHeightClass = embedded
    ? 'h-full relative overflow-hidden'
    : 'min-h-screen relative overflow-x-clip';
  const accentTextColor = p.isDark ? p.accent : p.text;
  const mutedStyle = { color: p.muted };
  const borderStyle = { borderColor: p.border };

  const googleCalendarUrl = buildGoogleCalendarUrl(invitation);

  // Smooth GPU 3D parallax transform for hero photo & text as user scrolls down/up
  const heroImageTransform = prefersReducedMotion
    ? undefined
    : adatRegion
      ? `perspective(1200px) translate3d(0, ${(heroScrollY * 0.3).toFixed(1)}px, -${Math.min(90, heroScrollY * 0.14).toFixed(1)}px) rotateX(${Math.min(6, heroScrollY * 0.012).toFixed(2)}deg) scale(${(
          1.02 +
          Math.min(heroScrollY, 800) * 0.00024
        ).toFixed(4)})`
      : `translate3d(0, ${(heroScrollY * 0.28).toFixed(1)}px, 0) scale(${(
          1 +
          Math.min(heroScrollY, 800) * 0.00022
        ).toFixed(4)})`;

  const heroContentTransform = prefersReducedMotion
    ? undefined
    : adatRegion
      ? `perspective(1200px) translate3d(0, ${(heroScrollY * -0.18).toFixed(1)}px, ${Math.max(0, 38 - heroScrollY * 0.08).toFixed(1)}px) rotateX(${Math.max(-9, -heroScrollY * 0.018).toFixed(2)}deg)`
      : `translate3d(0, ${(heroScrollY * -0.16).toFixed(1)}px, 0)`;

  const heroContentOpacity = prefersReducedMotion
    ? 1
    : Math.max(0.18, 1 - heroScrollY / (embedded ? 420 : 580));

  const heroContentBlur = prefersReducedMotion
    ? undefined
    : `blur(${Math.min(6, (heroScrollY / (embedded ? 460 : 620)) * 6).toFixed(2)}px)`;

  const coverTransitionStyle: React.CSSProperties = prefersReducedMotion
    ? { opacity: isCoverOpen ? 0 : 1, pointerEvents: isCoverOpen ? 'none' : 'auto' }
    : {
        opacity: isCoverOpen ? 0 : 1,
        transform: isCoverOpen ? 'scale(1.05) translate3d(0, -14px, 0)' : 'scale(1) translate3d(0, 0, 0)',
        filter: isCoverOpen ? 'blur(8px)' : 'blur(0px)',
        pointerEvents: isCoverOpen ? 'none' : 'auto',
        transition:
          'opacity 750ms cubic-bezier(0.22, 1, 0.36, 1), transform 850ms cubic-bezier(0.22, 1, 0.36, 1), filter 750ms cubic-bezier(0.22, 1, 0.36, 1)',
      };

  const coupleInitials = `${(invitation.groom.nickname[0] ?? 'A').toUpperCase()} & ${(
    invitation.bride.nickname[0] ?? 'B'
  ).toUpperCase()}`;

  return (
    <div
      className={rootHeightClass}
      style={{ backgroundColor: p.bg, color: p.text }}
    >
      {/* Subtle Ambient Theme Motion Engine */}
      {isCoverOpen && (
        <LuxuryAmbientLayer
          accentColor={p.accent}
          isDark={p.isDark}
          embedded={embedded}
          animationPreset={theme.animationPreset ?? 'gold-dust'}
          motionLevel={
            theme.motionLevel ??
            (theme.category === 'Animasi' ? 'Kaya Animasi' : 'Dinamis')
          }
        />
      )}

      {/* Top Reading Progress Hairline with Traveling Diamond Node */}
      <div
        className={`${embedded ? 'absolute' : 'fixed'} top-0 left-0 right-0 h-[2.5px] z-30 pointer-events-none transition-opacity duration-500 ${
          isCoverOpen ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      >
        <div
          className="h-full w-full origin-left"
          style={{
            background: `linear-gradient(to right, ${p.accent}66, ${p.accent})`,
            transform: `scaleX(${scrollProgress})`,
            transition: 'transform 85ms linear',
          }}
        />
        <span
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rotate-45 block shadow-sm"
          style={{
            left: `${(scrollProgress * 100).toFixed(2)}%`,
            backgroundColor: p.accent,
            opacity: scrollProgress > 0.01 ? 1 : 0,
            transition: 'left 85ms linear, opacity 200ms ease',
          }}
        />
      </div>

      {/* Opening Cover Screen — matched identically to catalog mockup stationery */}
      <div
        className={`${embedded ? 'absolute' : 'fixed'} inset-0 z-40 overflow-hidden`}
        style={coverTransitionStyle}
        aria-hidden={isCoverOpen}
      >
        <div className="relative z-40 w-full h-full">
        {(() => {
          const formattedDate = formatShortDate(invitation.akad.date);

          const openButton = (roundedClass = 'rounded-full') => (
            <button
              type="button"
              onClick={handleOpenInvitation}
              className={`btn-luxury-sheen inline-flex items-center justify-center gap-2.5 px-7 py-3 ${roundedClass} text-sm font-medium shadow-md transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap border border-white/25`}
              style={{
                backgroundColor: secCover.accentColor ?? p.accent,
                color: p.accentInk,
              }}
            >
              <MailOpen className="w-4 h-4" strokeWidth={1.75} />
              {customDesign.coverButtonLabel?.trim() || 'Buka Undangan'}
            </button>
          );

          return (
            <div
              className="relative w-full h-full flex flex-col items-center justify-between text-center overflow-hidden"
              style={{
                backgroundColor: secCover.bgColor ?? p.bg,
                color: secCover.textColor ?? p.text,
              }}
            >
              {/* Full-bleed framed stationery illustration matching catalog mockup */}
              {(secCover.bgImageUrl?.trim() || stationery.backdropImg) && (
                <img
                  src={secCover.bgImageUrl?.trim() || stationery.backdropImg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
                  style={{ opacity: secCover.bgOpacity ?? 1 }}
                />
              )}

              {/* Subtle soft center wash so live names & text stay super legible */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: p.isDark
                    ? 'radial-gradient(ellipse at 50% 48%, rgba(15,29,51,0.42) 0%, rgba(15,29,51,0.12) 60%, transparent 100%)'
                    : 'radial-gradient(ellipse at 50% 50%, rgba(255,253,248,0.62) 0%, rgba(255,253,248,0.16) 62%, transparent 100%)',
                }}
              />

              <div
                className={`relative z-10 w-full h-full max-w-md mx-auto flex flex-col items-center justify-between ${
                  embedded ? 'px-7 py-10' : 'px-8 py-14 sm:py-16'
                }`}
              >
                {/* Top eyebrow */}
                {!blkHidden(secCover, 'eyebrow') && (
                <div className="space-y-1 pt-2" style={blkStyle(secCover, 'eyebrow')}>
                  <p
                    className="text-[10px] font-mono-data uppercase tracking-[0.26em] font-medium"
                    style={{ color: secCover.accentColor ?? p.accent }}
                  >
                    {secCover.eyebrow?.trim() || stationery.coverEyebrow}
                  </p>
                  {stationery.variant === 'floral' && (
                    <p
                      className="font-display italic text-3xl sm:text-4xl font-medium tracking-wide pt-1"
                      style={{ color: p.text }}
                    >
                      {coupleInitials}
                    </p>
                  )}
                </div>
                )}

                {/* Signature centerpiece matching catalog mockup */}
                <div className="flex flex-col items-center justify-center my-auto space-y-4 w-full">
                  {!blkHidden(secCover, 'portrait') && (
                  <div style={blkStyle(secCover, 'portrait')}>
                  {stationery.portraitFrameStyle === 'pavilion' && stationery.pavilionImg ? (
                    <div className={`${embedded ? 'w-52' : 'w-64 sm:w-72'} mx-auto`}>
                      <img
                        src={stationery.pavilionImg}
                        alt={stationery.pavilionAlt ?? 'Ilustrasi Rumah Adat'}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto object-contain mix-blend-multiply select-none"
                      />
                    </div>
                  ) : stationery.portraitFrameStyle === 'oval-gold' ? (
                    <div
                      className={`${embedded ? 'w-36 h-44' : 'w-44 h-56 sm:w-48 sm:h-60'} rounded-full p-[3px] shadow-md`}
                      style={{
                        background: `linear-gradient(145deg, ${p.accent} 0%, #E7D2A2 50%, ${p.accent} 100%)`,
                      }}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden border-2 border-[#FFFDF8]">
                        <ResilientImage
                          src={invitation.heroPhoto}
                          alt={`Potret ${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                          className="w-full h-full object-cover"
                          fallbackBg={p.surfaceAlt}
                          fallbackText={p.muted}
                        />
                      </div>
                    </div>
                  ) : stationery.portraitFrameStyle === 'arch-starlight' ? (
                    <div
                      className={`${embedded ? 'w-40 h-52' : 'w-48 h-60 sm:w-52 sm:h-64'} rounded-t-full p-[2px] shadow-[0_0_28px_rgba(212,175,106,0.28)]`}
                      style={{
                        background: 'linear-gradient(180deg, #F3DFA8 0%, #C7A463 60%, #7F6331 100%)',
                      }}
                    >
                      <div className="w-full h-full rounded-t-full overflow-hidden bg-[#0F1D33]">
                        <ResilientImage
                          src={invitation.heroPhoto}
                          alt={`Potret ${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                          className="w-full h-full object-cover"
                          fallbackBg={p.surfaceAlt}
                          fallbackText={p.muted}
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`${embedded ? 'w-36 h-44' : 'w-44 h-52 sm:w-48 sm:h-56'} rounded-t-full p-[2px] shadow-sm`}
                      style={{
                        border: `1.5px solid ${p.border}`,
                        backgroundColor: p.surface,
                      }}
                    >
                      <div className="w-full h-full rounded-t-full overflow-hidden">
                        <ResilientImage
                          src={invitation.heroPhoto}
                          alt={`Potret ${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                          className="w-full h-full object-cover"
                          fallbackBg={p.surfaceAlt}
                          fallbackText={p.muted}
                        />
                      </div>
                    </div>
                  )}

                  </div>
                  )}

                  {!blkHidden(secCover, 'coupleName') && (
                  <div className="space-y-1.5" style={blkStyle(secCover, 'coupleName')}>
                    <h1
                      className={`font-display leading-[1.08] tracking-wide font-semibold ${
                        embedded ? 'text-3xl' : 'text-4xl sm:text-5xl'
                      }`}
                      style={{ color: p.isDark ? '#F7F2E8' : p.text }}
                    >
                      {invitation.groom.nickname}{' '}
                      <span className="italic font-normal" style={{ color: p.accent }}>
                        &amp;
                      </span>{' '}
                      {invitation.bride.nickname}
                    </h1>
                    <p
                      className="font-mono-data text-xs tracking-[0.2em]"
                      style={{ color: p.isDark ? '#D4AF6A' : p.muted }}
                    >
                      {formattedDate}
                    </p>
                  </div>
                  )}
                </div>

                {/* Guest greeting & Open button */}
                <div className="w-full space-y-3 pb-1">
                  {!blkHidden(secCover, 'guest') && (
                  <div
                    className="w-full border-t pt-3 space-y-0.5"
                    style={{ borderColor: `${secCover.accentColor ?? p.accent}55`, ...blkStyle(secCover, 'guest') }}
                  >
                    <p className="text-[11px]" style={{ color: secCover.mutedColor ?? p.muted }}>
                      {customDesign.coverGreetingLabel?.trim() || 'Kepada Yth.'}
                    </p>
                    <p className="font-display text-xl font-medium break-words">
                      {displayGuest}
                    </p>
                  </div>
                  )}
                  {!blkHidden(secCover, 'button') && (
                  <div className="pt-0.5" style={blkStyle(secCover, 'button')}>{openButton(stationery.coverButtonRounded)}</div>
                  )}
                </div>
              </div>

              {/* Custom elements added & positioned in Canva Studio */}
              <CanvasElementsOverlay
                elements={customElements}
                sectionId="cover"
                textColor={secCover.textColor ?? p.text}
                accentColor={secCover.accentColor ?? p.accent}
              />
            </div>
          );
        })()}
        </div>
      </div>

      {/* Main Scrollable Invitation Body */}
      <div
        ref={containerRef}
        className={`${
          embedded
            ? 'h-full overflow-y-auto overflow-x-hidden preview-scroll'
            : 'min-h-screen overflow-x-clip'
        } relative z-10 transition-opacity duration-700 ${isCoverOpen ? 'opacity-100' : 'opacity-0'}`}
      >
        {/* Subtle Back Button (Only full-page mode) */}
        {!embedded && onNavigateHome && (
          <div className="fixed top-4 left-4 z-30">
            <button
              type="button"
              onClick={onNavigateHome}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium ${
                adatRegion ? '' : 'backdrop-blur-md'
              } border transition-all duration-300 hover:opacity-100 opacity-95 cursor-pointer whitespace-nowrap shadow-sm`}
              style={{
                backgroundColor: p.isDark ? 'rgba(18,16,14,0.92)' : 'rgba(255,253,249,0.94)',
                color: p.text,
                borderColor: adatRegion ? `${p.accent}80` : p.border,
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Katalog
            </button>
          </div>
        )}

        {/* Section 1: Hero & Nama Mempelai matching catalog stationery */}
        {!secHero.hidden && (
        <section
          id="inv-sec-hero"
          className={`relative w-full flex flex-col items-center justify-center text-center overflow-hidden ${
            embedded ? 'min-h-[560px]' : 'min-h-[92vh]'
          }`}
          style={{
            backgroundColor: secHero.bgColor ?? p.bg,
            color: secHero.textColor ?? p.text,
          }}
        >
          {(secHero.bgImageUrl?.trim() || stationery.backdropImg) && (
            <img
              src={secHero.bgImageUrl?.trim() || stationery.backdropImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
              style={{ opacity: secHero.bgOpacity ?? 0.95 }}
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: p.isDark
                ? 'radial-gradient(ellipse at 50% 48%, rgba(15,29,51,0.45) 0%, rgba(15,29,51,0.18) 65%, rgba(15,29,51,0.65) 100%)'
                : 'radial-gradient(ellipse at 50% 48%, rgba(255,253,248,0.64) 0%, rgba(255,253,248,0.22) 65%, transparent 100%)',
            }}
          />

          <div
            className={`relative z-10 max-w-2xl mx-auto px-6 ${
              embedded ? 'py-14' : 'py-24'
            } space-y-4 will-change-transform flex flex-col items-center`}
            style={{
              transform: heroContentTransform,
              opacity: heroContentOpacity,
              filter: heroContentBlur,
              color: p.text,
            }}
          >
            {!blkHidden(secHero, 'portrait') && (
            <div style={blkStyle(secHero, 'portrait')}>
            {stationery.pavilionImg ? (
              <div className={`${embedded ? 'w-48' : 'w-64 sm:w-72'} mx-auto mb-1`}>
                <img
                  src={stationery.pavilionImg}
                  alt={stationery.pavilionAlt ?? 'Ilustrasi Adat'}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-contain mix-blend-multiply select-none"
                />
              </div>
            ) : (
              <div
                className={`${embedded ? 'w-28 h-36' : 'w-36 h-44 sm:w-40 sm:h-48'} rounded-t-full p-[2px] shadow-md mb-1`}
                style={{
                  border: `1.5px solid ${p.accent}`,
                  backgroundColor: p.isDark ? '#0F1D33' : p.surface,
                }}
              >
                <div className="w-full h-full rounded-t-full overflow-hidden">
                  <ResilientImage
                    src={invitation.heroPhoto}
                    alt={`Foto ${invitation.groom.nickname} dan ${invitation.bride.nickname}`}
                    className="w-full h-full object-cover"
                    fallbackBg={p.surfaceAlt}
                    fallbackText={p.muted}
                  />
                </div>
              </div>
            )}
            </div>
            )}

            {!blkHidden(secHero, 'eyebrow') && (
            <div style={blkStyle(secHero, 'eyebrow')}>
            <ScrollReveal
              variant="blur-focus"
              delay={120}
              duration={850}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <p
                className="text-xs tracking-[0.24em] uppercase font-medium"
                style={{ color: secHero.accentColor ?? p.accent }}
              >
                {secHero.eyebrow?.trim() || stationery.coverEyebrow}
              </p>
            </ScrollReveal>
            </div>
            )}

            {!blkHidden(secHero, 'coupleName') && (
            <div style={blkStyle(secHero, 'coupleName')} className="space-y-3">
            <ScrollReveal
              variant="blur-focus"
              delay={240}
              duration={1000}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <h2
                className={`font-display leading-[1.06] font-semibold ${
                  embedded ? 'text-4xl' : 'text-5xl sm:text-7xl'
                }`}
              >
                {invitation.groom.nickname} <span className="italic font-normal">&amp;</span>{' '}
                {invitation.bride.nickname}
              </h2>
            </ScrollReveal>

            <OrnamentalDivider
              accentColor={p.accent}
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="py-1"
            />
            </div>
            )}

            {!blkHidden(secHero, 'date') && (
            <div style={blkStyle(secHero, 'date')}>
            <ScrollReveal
              variant="fade-up"
              delay={360}
              duration={820}
              rootRef={observerRootRef}
              active={isCoverOpen}
              distance={20}
              withBlur
            >
              <div className="space-y-1">
                <p
                  className="text-sm"
                  style={{ color: adatRegion ? p.text : 'rgba(250,249,246,0.9)' }}
                >
                  {formatIndonesianDate(invitation.akad.date)}
                </p>
                <p
                  className="text-xs"
                  style={{ color: adatRegion ? p.muted : 'rgba(250,249,246,0.75)' }}
                >
                  {invitation.akad.venue}
                </p>
              </div>
            </ScrollReveal>
            </div>
            )}

            {!blkHidden(secHero, 'scrollHint') && (
            <div style={blkStyle(secHero, 'scrollHint')}>
            <ScrollReveal
              variant="fade"
              delay={540}
              duration={900}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <button
                type="button"
                onClick={handleScrollDownFromHero}
                className="mt-5 inline-flex flex-col items-center gap-1 opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                style={{ color: p.text }}
                aria-label="Gulir ke bawah"
              >
                <span className="text-[11px] tracking-[0.2em] uppercase">Gulir</span>
                <ChevronDown className="w-4 h-4 animate-float-gentle" />
              </button>
            </ScrollReveal>
            </div>
            )}
          </div>
          <CanvasElementsOverlay
            elements={customElements}
            sectionId="hero"
            textColor={secHero.textColor ?? p.text}
            accentColor={secHero.accentColor ?? p.accent}
          />
        </section>
        )}

        {/* Inner Container for Sections 2 - 8 */}
        <div className="relative overflow-hidden" style={{ backgroundColor: p.bg }}>
          {stationery.backdropImg && (
            <img
              src={stationery.backdropImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-top select-none"
              style={{ opacity: stationery.backdropOpacity }}
            />
          )}
          <div className={`relative z-10 ${embedded ? 'max-w-full px-5' : 'max-w-3xl mx-auto px-6 sm:px-8'}`}>
          {(() => {
          const bodySections: Partial<Record<CanvasSectionId, React.ReactNode>> = {
          quote: (
          <>
          {/* Section 2: Kutipan / Ayat */}
          {!secQuote.hidden && (
          <section
            id="inv-sec-quote"
            className="relative py-18 sm:py-24 text-center border-b overflow-hidden"
            style={secBgStyle('quote')}
          >
            {renderSecBgImg('quote')}
            <div className="relative z-10">
            {(() => {
              const quoteCard = (
                <div
                  className={`max-w-xl mx-auto space-y-6 relative overflow-hidden ${
                    adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass} p-7 pt-10 sm:p-11 sm:pt-12 shadow-lg` : ''
                  }`}
                  style={
                    adatRegion
                      ? {
                          backgroundColor: p.surface,
                          borderColor: `${p.accent}99`,
                          ...(adatCardPattern ?? {}),
                        }
                      : undefined
                  }
                >
                  {adatRegion && (
                    <AdatCornerFrame
                      region={adatRegion}
                      accentColor={p.accent}
                      secondaryColor={p.border}
                      size="md"
                    />
                  )}
                  <div className="relative z-10 space-y-5">
                  {!blkHidden(secQuote, 'eyebrow') && (
                  <div style={blkStyle(secQuote, 'eyebrow')}>
                  {adatRegion ? (
                    <div className="flex items-center justify-center">
                      <AdatSectionHeaderBadge
                        region={adatRegion}
                        label={secQuote.eyebrow?.trim() || adatMeta?.motifName}
                        accentColor={secQuote.accentColor ?? p.accent}
                        showMandala
                      />
                    </div>
                  ) : (
                    <OrnamentalDivider
                      accentColor={secQuote.accentColor ?? p.accent}
                      rootRef={observerRootRef}
                      active={isCoverOpen}
                    />
                  )}
                  </div>
                  )}

                  {!blkHidden(secQuote, 'text') && (
                  <div style={blkStyle(secQuote, 'text')}>
                  <ScrollReveal
                    variant="blur-focus"
                    delay={120}
                    duration={950}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                  >
                    <blockquote
                      className={`font-display italic leading-relaxed ${
                        embedded ? 'text-xl' : 'text-2xl sm:text-[1.85rem]'
                      }`}
                    >
                      &ldquo;{secQuote.description?.trim() || invitation.quote.text}&rdquo;
                    </blockquote>
                  </ScrollReveal>
                  </div>
                  )}

                  {!blkHidden(secQuote, 'source') && (
                  <div style={blkStyle(secQuote, 'source')}>
                  <ScrollReveal
                    variant="fade-up"
                    delay={240}
                    duration={750}
                    distance={16}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                    withBlur
                  >
                    <p className="text-xs tracking-[0.2em] uppercase" style={{ color: secQuote.mutedColor ?? p.muted }}>
                      {secQuote.heading?.trim() || invitation.quote.source}
                    </p>
                  </ScrollReveal>
                  </div>
                  )}
                  </div>
                </div>
              );

              if (!adatRegion) return quoteCard;
              return (
                <Adat3DScrollStage
                  mode="depth-zoom"
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                >
                  <Adat3DTiltStage
                    region={adatRegion}
                    accentColor={p.accent}
                    maxTilt={8}
                  >
                    {quoteCard}
                  </Adat3DTiltStage>
                </Adat3DScrollStage>
              );
            })()}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="quote"
              textColor={secQuote.textColor ?? p.text}
              accentColor={secQuote.accentColor ?? p.accent}
            />
          </section>
          )}

          {adatRegion && (
            <AdatTumpalBand
              region={adatRegion}
              accentColor={p.accent}
              height={14}
              className="my-1 opacity-90 rounded-sm overflow-hidden"
            />
          )}

          </>
          ),
          couple: (
          <>
          {/* Section 3: Profil Mempelai Pria & Wanita */}
          {!secCouple.hidden && (
          <section
            id="inv-sec-couple"
            className="relative py-18 sm:py-24 border-b overflow-hidden"
            style={secBgStyle('couple')}
          >
            {renderSecBgImg('couple')}
            <div className="relative z-10">
            {!blkHidden(secCouple, 'header') && (
            <div style={blkStyle(secCouple, 'header')}>
            <ScrollReveal
              variant="blur-focus"
              duration={880}
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center max-w-lg mx-auto space-y-2.5 mb-12"
            >
              <p className="text-xs tracking-[0.22em] uppercase" style={{ color: secCouple.accentColor ?? p.accent }}>
                {secCouple.eyebrow?.trim() || (adatMeta ? adatMeta.coupleHeading : 'Mempelai')}
              </p>
              <h3 className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}>
                {secCouple.heading?.trim() || (adatMeta ? adatMeta.greeting : "Assalamu’alaikum & Salam Sejahtera")}
              </h3>
              {adatRegion && (
                <AdatSectionDivider
                  region={adatRegion}
                  accentColor={secCouple.accentColor ?? p.accent}
                  compact
                  className="py-1"
                />
              )}
              <p className="text-sm leading-relaxed" style={{ color: secCouple.mutedColor ?? p.muted }}>
                {secCouple.description?.trim() || 'Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri hari bahagia kami.'}
              </p>
            </ScrollReveal>
            </div>
            )}

            <div className={`grid gap-12 items-center ${embedded ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
              {/* Groom */}
              <div className="text-center space-y-4" style={{ ...blkStyle(secCouple, 'groom'), ...(blkHidden(secCouple, 'groom') ? { display: 'none' } : {}) }}>
                {adatRegion && (
                  <AdatCardArchCap region={adatRegion} accentColor={p.accent} size="sm" className="-mb-2" />
                )}
                {adatRegion ? (
                  <Adat3DScrollStage
                    mode={embedded ? 'depth-zoom' : 'book-left'}
                    delay={80}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                    className={`${adatStage ? adatStage.portraitSizeClass : 'w-44 h-56'} mx-auto`}
                  >
                    <Adat3DTiltStage
                      region={adatRegion}
                      accentColor={p.accent}
                      maxTilt={12}
                      className="w-full h-full"
                    >
                      <div
                        className={`w-full h-full overflow-hidden relative ${
                          adatStage?.portraitOuterStyle
                            ? 'p-[4px] shadow-xl'
                            : adatStage?.portraitOuterClass ?? 'rounded-t-full border p-2'
                        }`}
                        style={{
                          borderColor: p.accent,
                          backgroundColor: adatStage?.portraitOuterStyle ? p.accent : p.surface,
                          ...(adatStage?.portraitOuterStyle ?? {}),
                        }}
                      >
                        <div
                          className={`w-full h-full overflow-hidden ${adatStage ? adatStage.portraitInnerClass : 'rounded-t-full'}`}
                          style={adatStage?.portraitInnerStyle}
                        >
                          <ResilientImage
                            src={invitation.groom.photoUrl}
                            alt={invitation.groom.fullName}
                            className="w-full h-full object-cover transition-transform duration-700 hover:scale-108"
                            objectPosition={invitation.groom.photoPosition ?? '69% 18%'}
                            fallbackBg={p.surfaceAlt}
                            fallbackText={p.muted}
                            fallbackLabel={invitation.groom.nickname}
                          />
                        </div>
                      </div>
                    </Adat3DTiltStage>
                  </Adat3DScrollStage>
                ) : (
                  <ScrollReveal
                    variant="clip-curtain"
                    delay={80}
                    duration={980}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                    className="w-44 h-56 mx-auto"
                  >
                    <div
                      className="w-full h-full overflow-hidden relative rounded-t-full border p-2"
                      style={{ borderColor: p.border }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-t-full">
                        <ResilientImage
                          src={invitation.groom.photoUrl}
                          alt={invitation.groom.fullName}
                          className="w-full h-full object-cover transition-transform duration-700 hover:scale-108"
                          objectPosition={invitation.groom.photoPosition ?? '69% 18%'}
                          fallbackBg={p.surfaceAlt}
                          fallbackText={p.muted}
                          fallbackLabel={invitation.groom.nickname}
                        />
                      </div>
                    </div>
                  </ScrollReveal>
                )}

                <ScrollReveal
                  variant={embedded ? 'blur-focus' : 'fade-left'}
                  delay={180}
                  duration={820}
                  withBlur
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                  className="space-y-1.5"
                >
                  <p className="text-xs tracking-wider uppercase" style={{ color: p.accent }}>
                    Mempelai Pria
                  </p>
                  <h4 className="font-display text-2xl sm:text-3xl font-medium">
                    {invitation.groom.fullName}
                  </h4>
                  <p className="text-xs leading-relaxed max-w-xs mx-auto" style={mutedStyle}>
                    {invitation.groom.parentsLabel}
                  </p>
                  {invitation.groom.instagram && (
                    <a
                      href={`https://instagram.com/${invitation.groom.instagram.replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs pt-1 hover:opacity-75 transition-opacity"
                      style={{ color: accentTextColor }}
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      {invitation.groom.instagram}
                    </a>
                  )}
                </ScrollReveal>
              </div>

              {/* Bride */}
              <div className="text-center space-y-4" style={{ ...blkStyle(secCouple, 'bride'), ...(blkHidden(secCouple, 'bride') ? { display: 'none' } : {}) }}>
                {adatRegion && (
                  <AdatCardArchCap region={adatRegion} accentColor={p.accent} size="sm" className="-mb-2" />
                )}
                {adatRegion ? (
                  <Adat3DScrollStage
                    mode={embedded ? 'depth-zoom' : 'book-right'}
                    delay={160}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                    className={`${adatStage ? adatStage.portraitSizeClass : 'w-44 h-56'} mx-auto`}
                  >
                    <Adat3DTiltStage
                      region={adatRegion}
                      accentColor={p.accent}
                      maxTilt={12}
                      delayMs={450}
                      className="w-full h-full"
                    >
                      <div
                        className={`w-full h-full overflow-hidden relative ${
                          adatStage?.portraitOuterStyle
                            ? 'p-[4px] shadow-xl'
                            : adatStage?.portraitOuterClass ?? 'rounded-t-full border p-2'
                        }`}
                        style={{
                          borderColor: p.accent,
                          backgroundColor: adatStage?.portraitOuterStyle ? p.accent : p.surface,
                          ...(adatStage?.portraitOuterStyle ?? {}),
                        }}
                      >
                        <div
                          className={`w-full h-full overflow-hidden ${adatStage ? adatStage.portraitInnerClass : 'rounded-t-full'}`}
                          style={adatStage?.portraitInnerStyle}
                        >
                          <ResilientImage
                            src={invitation.bride.photoUrl}
                            alt={invitation.bride.fullName}
                            className="w-full h-full object-cover transition-transform duration-700 hover:scale-108"
                            objectPosition={invitation.bride.photoPosition ?? '36% 18%'}
                            fallbackBg={p.surfaceAlt}
                            fallbackText={p.muted}
                            fallbackLabel={invitation.bride.nickname}
                          />
                        </div>
                      </div>
                    </Adat3DTiltStage>
                  </Adat3DScrollStage>
                ) : (
                  <ScrollReveal
                    variant="clip-curtain"
                    delay={160}
                    duration={980}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                    className="w-44 h-56 mx-auto"
                  >
                    <div
                      className="w-full h-full overflow-hidden relative rounded-t-full border p-2"
                      style={{ borderColor: p.border }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-t-full">
                        <ResilientImage
                          src={invitation.bride.photoUrl}
                          alt={invitation.bride.fullName}
                          className="w-full h-full object-cover transition-transform duration-700 hover:scale-108"
                          objectPosition={invitation.bride.photoPosition ?? '36% 18%'}
                          fallbackBg={p.surfaceAlt}
                          fallbackText={p.muted}
                          fallbackLabel={invitation.bride.nickname}
                        />
                      </div>
                    </div>
                  </ScrollReveal>
                )}

                <ScrollReveal
                  variant={embedded ? 'blur-focus' : 'fade-right'}
                  delay={260}
                  duration={820}
                  withBlur
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                  className="space-y-1.5"
                >
                  <p className="text-xs tracking-wider uppercase" style={{ color: p.accent }}>
                    Mempelai Wanita
                  </p>
                  <h4 className="font-display text-2xl sm:text-3xl font-medium">
                    {invitation.bride.fullName}
                  </h4>
                  <p className="text-xs leading-relaxed max-w-xs mx-auto" style={mutedStyle}>
                    {invitation.bride.parentsLabel}
                  </p>
                  {invitation.bride.instagram && (
                    <a
                      href={`https://instagram.com/${invitation.bride.instagram.replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs pt-1 hover:opacity-75 transition-opacity"
                      style={{ color: accentTextColor }}
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      {invitation.bride.instagram}
                    </a>
                  )}
                </ScrollReveal>
              </div>
            </div>
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="couple"
              textColor={secCouple.textColor ?? p.text}
              accentColor={secCouple.accentColor ?? p.accent}
            />
          </section>
          )}

          {adatRegion && (
            <AdatTumpalBand
              region={adatRegion}
              accentColor={p.accent}
              height={14}
              flip
              className="my-1 opacity-90 rounded-sm overflow-hidden"
            />
          )}

          </>
          ),
          countdown: (
          <>
          {/* Section 4: Countdown & Simpan ke Kalender */}
          {!secCountdown.hidden && (
          <section
            id="inv-sec-countdown"
            className="relative py-18 sm:py-24 text-center border-b overflow-hidden"
            style={secBgStyle('countdown')}
          >
            {renderSecBgImg('countdown')}
            <div className="relative z-10">
            {!blkHidden(secCountdown, 'header') && (
            <div style={blkStyle(secCountdown, 'header')}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="space-y-2 mb-9"
            >
              {adatRegion && (
                <AdatSectionHeaderBadge
                  region={adatRegion}
                  label={adatMeta?.ornamentAccentLabel}
                  accentColor={secCountdown.accentColor ?? p.accent}
                />
              )}
              <p className="text-xs tracking-[0.22em] uppercase" style={{ color: secCountdown.accentColor ?? p.accent }}>
                {secCountdown.eyebrow?.trim() || 'Menghitung Hari'}
              </p>
              <h3 className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}>
                {secCountdown.heading?.trim() || 'Menuju Hari Bahagia'}
              </h3>
            </ScrollReveal>
            </div>
            )}

            {stationery.pavilionImg && !blkHidden(secCountdown, 'pavilion') && (
              <div className={`${embedded ? 'w-44' : 'w-56'} mx-auto mb-7`} style={blkStyle(secCountdown, 'pavilion')}>
                <img
                  src={stationery.pavilionImg}
                  alt={stationery.pavilionAlt ?? 'Ilustrasi Adat'}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-contain mix-blend-multiply select-none"
                />
              </div>
            )}

            {!blkHidden(secCountdown, 'timer') && (
            <div style={blkStyle(secCountdown, 'timer')}>
            {countdown.isPast ? (
              <ScrollReveal variant="blur-focus" rootRef={observerRootRef} active={isCoverOpen}>
                <p className="text-sm mb-8" style={mutedStyle}>
                  Acara pernikahan telah berlangsung. Terima kasih atas doa dan kehadirannya.
                </p>
              </ScrollReveal>
            ) : (
              <div className="grid grid-cols-4 gap-3 max-w-md mx-auto mb-9">
                {[
                  { label: 'Hari', val: countdown.days },
                  { label: 'Jam', val: countdown.hours },
                  { label: 'Menit', val: countdown.minutes },
                  { label: 'Detik', val: countdown.seconds },
                ].map((unit, idx) => {
                  const formatted = String(unit.val).padStart(2, '0');
                  const box = (
                    <div
                      className={`luxury-card py-4 pt-5 px-2 relative overflow-hidden shadow-md ${
                        adatStage ? adatStage.countdownRadiusClass : 'border-2 rounded-xl'
                      }`}
                      style={{
                        backgroundColor: p.surface,
                        borderColor: adatRegion ? `${p.accent}99` : p.border,
                      }}
                    >
                      {adatRegion && (
                        <AdatTumpalBand
                          region={adatRegion}
                          accentColor={p.accent}
                          height={8}
                          flip
                          className="absolute top-0 inset-x-0"
                        />
                      )}
                      <p className="font-mono-data text-2xl sm:text-3xl font-medium">
                        {adatRegion ? <Adat3DFlipDigit value={formatted} /> : formatted}
                      </p>
                      <p className="text-xs mt-1" style={mutedStyle}>
                        {unit.label}
                      </p>
                    </div>
                  );

                  if (adatRegion) {
                    return (
                      <Adat3DScrollStage
                        key={unit.label}
                        mode={idx % 2 === 0 ? 'flip-up' : 'flip-down'}
                        delay={idx * 90}
                        rootRef={observerRootRef}
                        active={isCoverOpen}
                      >
                        <Adat3DTiltStage
                          region={adatRegion}
                          accentColor={p.accent}
                          maxTilt={14}
                          delayMs={idx * 180}
                        >
                          {box}
                        </Adat3DTiltStage>
                      </Adat3DScrollStage>
                    );
                  }

                  return (
                    <ScrollReveal
                      key={unit.label}
                      variant="zoom-soft"
                      delay={idx * 90}
                      duration={780}
                      withBlur
                      rootRef={observerRootRef}
                      active={isCoverOpen}
                    >
                      {box}
                    </ScrollReveal>
                  );
                })}
              </div>
            )}
            </div>
            )}

            {!blkHidden(secCountdown, 'actions') && (
            <div style={blkStyle(secCountdown, 'actions')}>
            <ScrollReveal
              variant="fade-up"
              delay={220}
              withBlur
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="flex flex-wrap items-center justify-center gap-3"
            >
              <a
                href={googleCalendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-luxury-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium transition-transform duration-300 hover:scale-[1.03] whitespace-nowrap"
                style={{ backgroundColor: p.accent, color: p.accentInk }}
              >
                <CalendarPlus className="w-4 h-4" />
                Simpan ke Google Calendar
              </a>
              <button
                type="button"
                onClick={() => downloadIcsCalendar(invitation)}
                className="luxury-card inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap"
                style={{ borderColor: p.border, color: p.text, backgroundColor: p.surface }}
              >
                <Download className="w-4 h-4" />
                Unduh File .ics
              </button>
            </ScrollReveal>
            </div>
            )}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="countdown"
              textColor={secCountdown.textColor ?? p.text}
              accentColor={secCountdown.accentColor ?? p.accent}
            />
          </section>
          )}

          {adatRegion && (
            <AdatTumpalBand
              region={adatRegion}
              accentColor={p.accent}
              height={14}
              className="my-1 opacity-90 rounded-sm overflow-hidden"
            />
          )}

          </>
          ),
          events: (
          <>
          {/* Section 5: Detail Acara & Google Maps (+ Live Stream & QR Check-in) */}
          {!secEvents.hidden && (
          <section
            id="inv-sec-events"
            className="relative py-18 sm:py-24 border-b overflow-hidden"
            style={secBgStyle('events')}
          >
            {renderSecBgImg('events')}
            <div className="relative z-10">
            {!blkHidden(secEvents, 'header') && (
            <div style={blkStyle(secEvents, 'header')}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center space-y-2 mb-10"
            >
              <p className="text-xs tracking-[0.22em] uppercase" style={{ color: secEvents.accentColor ?? p.accent }}>
                {secEvents.eyebrow?.trim() || (adatMeta ? adatMeta.ceremonyTitle : 'Rangkaian Acara')}
              </p>
              <h3 className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}>
                {secEvents.heading?.trim() || 'Waktu & Lokasi'}
              </h3>
              {secEvents.description?.trim() && (
                <p className="text-xs max-w-md mx-auto leading-relaxed" style={{ color: secEvents.mutedColor ?? p.muted }}>
                  {secEvents.description}
                </p>
              )}
              {adatRegion && (
                <AdatSectionDivider
                  region={adatRegion}
                  accentColor={secEvents.accentColor ?? p.accent}
                  compact
                  className="pt-1"
                />
              )}
            </ScrollReveal>
            </div>
            )}

            <div className={`grid gap-6 ${embedded ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
              {[invitation.akad, invitation.resepsi].map((eventItem, idx) => {
                const evKey = idx === 0 ? 'akad' : 'resepsi';
                if (blkHidden(secEvents, evKey)) return null;
                const cardInner = (
                  <div
                    style={blkStyle(secEvents, evKey)}
                    className="h-full"
                  >
                  <div
                    className={`luxury-card h-full p-6 pt-9 sm:p-8 sm:pt-10 text-center flex flex-col justify-between space-y-5 relative overflow-hidden shadow-lg ${
                      adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                    }`}
                    style={{
                      backgroundColor: p.surface,
                      borderColor: adatRegion ? p.accent : p.border,
                      ...(adatCardPattern ?? {}),
                    }}
                  >
                    {adatRegion && (
                      <AdatCornerFrame
                        region={adatRegion}
                        accentColor={p.accent}
                        secondaryColor={p.border}
                        size="sm"
                      />
                    )}
                    <div className="relative z-10 space-y-3">
                      {adatRegion && (
                        <AdatCardArchCap
                          region={adatRegion}
                          accentColor={p.accent}
                          size="sm"
                          className="mb-1"
                        />
                      )}
                      <h4 className="font-display text-2xl sm:text-3xl font-medium">
                        {eventItem.label}
                      </h4>
                      {adatRegion ? (
                        <AdatSectionDivider
                          region={adatRegion}
                          accentColor={p.accent}
                          compact
                        />
                      ) : (
                        <OrnamentalDivider
                          accentColor={p.accent}
                          rootRef={observerRootRef}
                          active={isCoverOpen}
                        />
                      )}
                      <p className="text-sm font-medium">{formatIndonesianDate(eventItem.date)}</p>
                      <p className="text-xs font-mono-data" style={mutedStyle}>
                        Pukul {eventItem.startTime} – {eventItem.endTime} WIB
                      </p>
                      <div className="pt-2 space-y-1">
                        <p className="text-sm font-medium">{eventItem.venue}</p>
                        <p className="text-xs leading-relaxed" style={mutedStyle}>
                          {eventItem.address}
                        </p>
                      </div>
                    </div>
                    <div className="pt-2">
                      <a
                        href={eventItem.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium border w-full transition-colors duration-300 hover:opacity-80 whitespace-nowrap"
                        style={{ borderColor: p.border, color: p.text }}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Buka Google Maps
                      </a>
                    </div>
                  </div>
                  </div>
                );

                if (adatRegion) {
                  return (
                    <Adat3DScrollStage
                      key={eventItem.label}
                      mode={embedded ? 'depth-zoom' : idx === 0 ? 'book-left' : 'book-right'}
                      delay={idx * 150}
                      rootRef={observerRootRef}
                      active={isCoverOpen}
                      className="h-full"
                    >
                      <Adat3DTiltStage
                        region={adatRegion}
                        accentColor={p.accent}
                        maxTilt={9}
                        delayMs={idx * 320}
                        className="h-full"
                      >
                        {cardInner}
                      </Adat3DTiltStage>
                    </Adat3DScrollStage>
                  );
                }

                return (
                  <ScrollReveal
                    key={eventItem.label}
                    variant={embedded ? 'blur-focus' : idx === 0 ? 'fade-left' : 'fade-right'}
                    delay={idx * 140}
                    duration={860}
                    withBlur
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                    className="h-full"
                  >
                    {cardInner}
                  </ScrollReveal>
                );
              })}
            </div>

            {/* Live Stream & QR Check-in for Exclusive */}
            {!blkHidden(secEvents, 'qr') && (invitation.liveStreamUrl || invitation.packageTier === 'Eksklusif') && (() => {
              const qrCard = (
                <div style={blkStyle(secEvents, 'qr')}>
                <div
                  className={`mt-6 p-6 pt-8 sm:p-7 sm:pt-9 flex flex-col gap-6 items-center justify-between relative overflow-hidden shadow-md ${
                    adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                  } ${
                    embedded ? 'text-center' : 'sm:flex-row sm:text-left'
                  }`}
                  style={{
                    backgroundColor: p.surfaceAlt,
                    borderColor: adatRegion ? `${p.accent}99` : p.border,
                    ...(adatCardPattern ?? {}),
                  }}
                >
                  {adatRegion && (
                    <AdatCornerFrame
                      region={adatRegion}
                      accentColor={p.accent}
                      secondaryColor={p.border}
                      size="sm"
                    />
                  )}
                  <div className="relative z-10 space-y-2 max-w-sm">
                    <div
                      className="inline-flex items-center gap-2 text-xs font-medium"
                      style={{ color: accentTextColor }}
                    >
                      <QrCode className="w-4 h-4" />
                      Kartu Akses Tamu — {displayGuest}
                    </div>
                    <p className="text-xs leading-relaxed" style={mutedStyle}>
                      Tunjukkan kode QR ini di meja registrasi untuk proses check-in yang cepat dan
                      nyaman.
                    </p>
                    {invitation.liveStreamUrl && (
                      <div className="pt-1">
                        <a
                          href={invitation.liveStreamUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4 hover:opacity-75"
                          style={{ color: accentTextColor }}
                        >
                          <Video className="w-3.5 h-3.5" />
                          Tautan Live Streaming Acara
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  <div
                    className="p-3 bg-white rounded-xl border shrink-0 transition-transform duration-500 hover:scale-105 shadow-md"
                    style={{
                      borderColor: p.border,
                      transform: adatRegion ? 'translateZ(22px)' : undefined,
                    }}
                    aria-label="Kode QR Check-in tamu"
                  >
                    <svg
                      width="88"
                      height="88"
                      viewBox="0 0 11 11"
                      shapeRendering="crispEdges"
                      className="block"
                    >
                      {qrPattern.map((row, rIdx) =>
                        row.map((cell, cIdx) =>
                          cell ? (
                            <rect
                              key={`${rIdx}-${cIdx}`}
                              x={cIdx}
                              y={rIdx}
                              width="1"
                              height="1"
                              fill="#181715"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                  </div>
                </div>
                </div>
              );

              if (adatRegion) {
                return (
                  <Adat3DScrollStage
                    mode="prism-tilt"
                    delay={140}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                  >
                    <Adat3DTiltStage
                      region={adatRegion}
                      accentColor={p.accent}
                      maxTilt={7}
                    >
                      {qrCard}
                    </Adat3DTiltStage>
                  </Adat3DScrollStage>
                );
              }

              return (
                <ScrollReveal
                  variant="clip-curtain"
                  delay={140}
                  duration={920}
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                >
                  {qrCard}
                </ScrollReveal>
              );
            })()}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="events"
              textColor={secEvents.textColor ?? p.text}
              accentColor={secEvents.accentColor ?? p.accent}
            />
          </section>
          )}

          {adatRegion && (
            <AdatTumpalBand
              region={adatRegion}
              accentColor={p.accent}
              height={14}
              flip
              className="my-1 opacity-90 rounded-sm overflow-hidden"
            />
          )}

          </>
          ),
          gallery: (
          <>
          {/* Section 6: Galeri Foto & Love Story */}
          {!secGallery.hidden && (
          <section
            id="inv-sec-gallery"
            className="relative py-18 sm:py-24 border-b overflow-hidden"
            style={secBgStyle('gallery')}
          >
            {renderSecBgImg('gallery')}
            <div className="relative z-10">
            {!blkHidden(secGallery, 'header') && (
            <div style={blkStyle(secGallery, 'header')}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center space-y-2 mb-10"
            >
              {adatRegion && (
                <AdatSectionHeaderBadge
                  region={adatRegion}
                  label={theme.regionLabel ? `Kisah Adat ${theme.regionLabel}` : undefined}
                  accentColor={secGallery.accentColor ?? p.accent}
                />
              )}
              <p className="text-xs tracking-[0.22em] uppercase" style={{ color: secGallery.accentColor ?? p.accent }}>
                {secGallery.eyebrow?.trim() || 'Kisah & Momen'}
              </p>
              <h3 className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}>
                {secGallery.heading?.trim() || 'Love Story & Galeri'}
              </h3>
              {secGallery.description?.trim() && (
                <p className="text-xs max-w-md mx-auto leading-relaxed" style={{ color: secGallery.mutedColor ?? p.muted }}>
                  {secGallery.description}
                </p>
              )}
            </ScrollReveal>
            </div>
            )}

            {!blkHidden(secGallery, 'story') && invitation.loveStory.length > 0 && (
              <div className="max-w-lg mx-auto mb-12 space-y-8 relative" style={blkStyle(secGallery, 'story')}>
                {invitation.loveStory.map((story, idx) => {
                  const row = (
                    <div className="grid grid-cols-[64px_1fr] gap-4 items-start">
                      <p
                        className="font-mono-data text-sm font-medium pt-0.5"
                        style={{ color: p.accent }}
                      >
                        {story.year}
                      </p>
                      <div className="pb-6 border-b space-y-1.5" style={borderStyle}>
                        <h4 className="font-display text-xl font-medium">{story.title}</h4>
                        <p className="text-xs sm:text-sm leading-relaxed" style={mutedStyle}>
                          {story.story}
                        </p>
                      </div>
                    </div>
                  );
                  if (adatRegion) {
                    return (
                      <Adat3DScrollStage
                        key={story.id}
                        mode={idx % 2 === 0 ? 'book-left' : 'book-right'}
                        delay={idx * 100}
                        rootRef={observerRootRef}
                        active={isCoverOpen}
                      >
                        {row}
                      </Adat3DScrollStage>
                    );
                  }
                  return (
                    <ScrollReveal
                      key={story.id}
                      variant={embedded ? 'blur-focus' : idx % 2 === 0 ? 'fade-left' : 'fade-right'}
                      delay={idx * 100}
                      duration={840}
                      withBlur
                      rootRef={observerRootRef}
                      active={isCoverOpen}
                    >
                      {row}
                    </ScrollReveal>
                  );
                })}
              </div>
            )}

            {!blkHidden(secGallery, 'grid') && invitation.galleryPhotos.length > 0 && (
              <div className={`grid gap-3.5 ${embedded ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`} style={blkStyle(secGallery, 'grid')}>
                {invitation.galleryPhotos.map((photo, index) => {
                  const tile = (
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(photo)}
                      className={`group luxury-card relative block w-full aspect-[3/4] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 shadow-md ${
                        adatStage ? adatStage.galleryFrameClass : 'rounded-xl border'
                      }`}
                      style={{
                        borderColor: adatRegion ? `${p.accent}80` : p.border,
                        backgroundColor: adatRegion ? p.surface : undefined,
                      }}
                      aria-label={`Lihat foto galeri ${index + 1}`}
                    >
                      <ResilientImage
                        src={photo}
                        alt={`Galeri ${invitation.groom.nickname} & ${invitation.bride.nickname} ${index + 1}`}
                        className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 ${
                          adatStage ? adatStage.galleryImgClass : 'rounded-lg'
                        }`}
                        fallbackBg={p.surfaceAlt}
                        fallbackText={p.muted}
                      />
                    </button>
                  );
                  if (adatRegion) {
                    return (
                      <Adat3DScrollStage
                        key={`${photo}-${index}`}
                        mode="prism-tilt"
                        delay={(index % 4) * 100}
                        rootRef={observerRootRef}
                        active={isCoverOpen}
                      >
                        <Adat3DTiltStage
                          region={adatRegion}
                          accentColor={p.accent}
                          maxTilt={13}
                          delayMs={(index % 4) * 240}
                        >
                          {tile}
                        </Adat3DTiltStage>
                      </Adat3DScrollStage>
                    );
                  }
                  return (
                    <ScrollReveal
                      key={`${photo}-${index}`}
                      variant="clip-curtain"
                      delay={(index % 4) * 100}
                      duration={940}
                      rootRef={observerRootRef}
                      active={isCoverOpen}
                    >
                      {tile}
                    </ScrollReveal>
                  );
                })}
              </div>
            )}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="gallery"
              textColor={secGallery.textColor ?? p.text}
              accentColor={secGallery.accentColor ?? p.accent}
            />
          </section>
          )}

          {adatRegion && (
            <AdatTumpalBand
              region={adatRegion}
              accentColor={p.accent}
              height={14}
              className="my-1 opacity-90 rounded-sm overflow-hidden"
            />
          )}

          </>
          ),
          gift: (
          <>
          {/* Section 7: Amplop Digital & Kado Fisik */}
          {!secGift.hidden && (
          <section
            id="inv-sec-gift"
            className="relative py-18 sm:py-24 border-b overflow-hidden"
            style={secBgStyle('gift')}
          >
            {renderSecBgImg('gift')}
            <div className="relative z-10">
            {!blkHidden(secGift, 'header') && (
            <div style={blkStyle(secGift, 'header')}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center max-w-md mx-auto space-y-2 mb-10"
            >
              <p className="text-xs tracking-[0.22em] uppercase" style={{ color: secGift.accentColor ?? p.accent }}>
                {secGift.eyebrow?.trim() || (adatMeta ? adatMeta.giftLabel : 'Tanda Kasih')}
              </p>
              <h3 className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}>
                {secGift.heading?.trim() || 'Amplop Digital & Kado'}
              </h3>
              {adatRegion && (
                <AdatSectionDivider
                  region={adatRegion}
                  accentColor={secGift.accentColor ?? p.accent}
                  compact
                  className="py-1"
                />
              )}
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: secGift.mutedColor ?? p.muted }}>
                {secGift.description?.trim() || 'Doa restu Anda adalah karunia terbesar bagi kami. Apabila berkenan memberikan tanda kasih, dapat melalui tautan di bawah ini.'}
              </p>
            </ScrollReveal>
            </div>
            )}

            <div className="grid gap-4 max-w-xl mx-auto">
              {!blkHidden(secGift, 'banks') && (
              <div className="grid gap-4" style={blkStyle(secGift, 'banks')}>
              {invitation.bankAccounts.map((bank, idx) => {
                const isCopied = copiedId === bank.id;
                const bankCard = (
                  <div
                    className={`luxury-card p-5 pt-7 sm:p-6 sm:pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden shadow-md ${
                      adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                    }`}
                    style={{
                      backgroundColor: p.surface,
                      borderColor: adatRegion ? `${p.accent}99` : p.border,
                      ...(adatCardPattern ?? {}),
                    }}
                  >
                    {adatRegion && (
                      <AdatCornerFrame
                        region={adatRegion}
                        accentColor={p.accent}
                        secondaryColor={p.border}
                        size="sm"
                      />
                    )}
                    <div className="relative z-10 space-y-1">
                      <p className="text-xs font-medium" style={mutedStyle}>
                        Transfer Bank · {bank.bankName}
                      </p>
                      <p className="font-mono-data text-lg sm:text-xl font-medium tracking-tight">
                        {bank.accountNumber}
                      </p>
                      <p className="text-xs" style={mutedStyle}>
                        a.n. {bank.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(bank.id, bank.accountNumber)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: isCopied ? p.accent : 'transparent',
                        color: isCopied ? p.accentInk : p.text,
                        borderColor: isCopied ? p.accent : p.border,
                      }}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {isCopied ? 'Tersalin' : 'Salin Rekening'}
                    </button>
                  </div>
                );
                if (adatRegion) {
                  return (
                    <Adat3DScrollStage
                      key={bank.id}
                      mode="flip-up"
                      delay={idx * 110}
                      rootRef={observerRootRef}
                      active={isCoverOpen}
                    >
                      <Adat3DTiltStage
                        region={adatRegion}
                        accentColor={p.accent}
                        maxTilt={9}
                        delayMs={idx * 260}
                      >
                        {bankCard}
                      </Adat3DTiltStage>
                    </Adat3DScrollStage>
                  );
                }
                return (
                  <ScrollReveal
                    key={bank.id}
                    variant="blur-focus"
                    delay={idx * 110}
                    duration={840}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                  >
                    {bankCard}
                  </ScrollReveal>
                );
              })}
              </div>
              )}

              {!blkHidden(secGift, 'address') && invitation.giftAddress.address && (() => {
                const giftCard = (
                  <div style={blkStyle(secGift, 'address')}>
                  <div
                    className={`luxury-card p-5 pt-7 sm:p-6 sm:pt-8 space-y-3 relative overflow-hidden shadow-md ${
                      adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                    }`}
                    style={{
                      backgroundColor: p.surfaceAlt,
                      borderColor: adatRegion ? `${p.accent}99` : p.border,
                      ...(adatCardPattern ?? {}),
                    }}
                  >
                    {adatRegion && (
                      <AdatCornerFrame
                        region={adatRegion}
                        accentColor={p.accent}
                        secondaryColor={p.border}
                        size="sm"
                      />
                    )}
                    <div className="relative z-10 flex items-start gap-3">
                      <Gift className="w-4 h-4 mt-0.5 shrink-0" style={{ color: p.accent }} />
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Kirim Kado Fisik</p>
                        <p className="text-xs" style={mutedStyle}>
                          {invitation.giftAddress.recipient} · {invitation.giftAddress.phone}
                        </p>
                        <p className="text-xs leading-relaxed" style={mutedStyle}>
                          {invitation.giftAddress.address}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          'gift-address',
                          `${invitation.giftAddress.recipient} (${invitation.giftAddress.phone}) - ${invitation.giftAddress.address}`
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: copiedId === 'gift-address' ? p.accent : p.surface,
                        color: copiedId === 'gift-address' ? p.accentInk : p.text,
                        borderColor: copiedId === 'gift-address' ? p.accent : p.border,
                      }}
                    >
                      {copiedId === 'gift-address' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === 'gift-address' ? 'Alamat Tersalin' : 'Salin Alamat'}
                    </button>
                  </div>
                  </div>
                );
                if (adatRegion) {
                  return (
                    <Adat3DScrollStage
                      mode="depth-zoom"
                      delay={150}
                      rootRef={observerRootRef}
                      active={isCoverOpen}
                    >
                      <Adat3DTiltStage
                        region={adatRegion}
                        accentColor={p.accent}
                        maxTilt={8}
                      >
                        {giftCard}
                      </Adat3DTiltStage>
                    </Adat3DScrollStage>
                  );
                }
                return (
                  <ScrollReveal
                    variant="zoom-soft"
                    delay={150}
                    duration={840}
                    withBlur
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                  >
                    {giftCard}
                  </ScrollReveal>
                );
              })()}
            </div>
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="gift"
              textColor={secGift.textColor ?? p.text}
              accentColor={secGift.accentColor ?? p.accent}
            />
          </section>
          )}

          {adatRegion && (
            <AdatTumpalBand
              region={adatRegion}
              accentColor={p.accent}
              height={14}
              flip
              className="my-1 opacity-90 rounded-sm overflow-hidden"
            />
          )}

          </>
          ),
          rsvp: (
          <>
          {/* Section 8: RSVP & Ucapan */}
          {!secRsvp.hidden && (
          <section
            id="inv-sec-rsvp"
            className="relative py-18 sm:py-24 overflow-hidden"
            style={secBgStyle('rsvp')}
          >
            {renderSecBgImg('rsvp')}
            <div className="relative z-10">
            {!blkHidden(secRsvp, 'header') && (
            <div style={blkStyle(secRsvp, 'header')}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center space-y-2 mb-10"
            >
              {adatRegion && (
                <AdatSectionHeaderBadge
                  region={adatRegion}
                  label={theme.regionLabel ? `Buku Tamu · ${theme.regionLabel}` : undefined}
                  accentColor={secRsvp.accentColor ?? p.accent}
                />
              )}
              <p className="text-xs tracking-[0.22em] uppercase" style={{ color: secRsvp.accentColor ?? p.accent }}>
                {secRsvp.eyebrow?.trim() || 'Konfirmasi Kehadiran'}
              </p>
              <h3 className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}>
                {secRsvp.heading?.trim() || 'RSVP & Ucapan'}
              </h3>
              <p className="text-xs font-mono-data" style={{ color: secRsvp.mutedColor ?? p.muted }}>
                {invitationRsvps.length} ucapan · {attendingCount} tamu konfirmasi hadir
              </p>
            </ScrollReveal>
            </div>
            )}

            {!blkHidden(secRsvp, 'form') && (() => {
              const rsvpBg = secRsvp.cardBg ?? (stationery.rsvpIvoryCard ? stationery.rsvpCardBg ?? '#F9F5EC' : p.surface);
              const rsvpText = secRsvp.textColor ?? (stationery.rsvpIvoryCard ? stationery.rsvpCardTextColor ?? '#16243B' : p.text);
              const rsvpMuted = secRsvp.mutedColor ?? (stationery.rsvpIvoryCard ? stationery.rsvpCardMutedColor ?? '#56647B' : p.muted);
              const rsvpBorder = secRsvp.cardBorderColor ?? (stationery.rsvpIvoryCard ? stationery.rsvpCardBorderColor ?? '#D4AF6A' : (adatRegion ? p.accent : p.border));
              const rsvpLabelStyle = { color: rsvpMuted };

              const rsvpForm = (
                <div style={blkStyle(secRsvp, 'form')}>
                <form
                  onSubmit={handleRsvpSubmit}
                  className={`max-w-lg mx-auto p-6 pt-9 sm:p-8 sm:pt-10 space-y-4 mb-10 relative overflow-hidden shadow-lg ${
                    adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                  }`}
                  style={{
                    backgroundColor: rsvpBg,
                    color: rsvpText,
                    borderColor: rsvpBorder,
                    ...(stationery.rsvpIvoryCard ? {} : (adatCardPattern ?? {})),
                  }}
                >
                  {adatRegion && (
                    <AdatCornerFrame
                      region={adatRegion}
                      accentColor={p.accent}
                      secondaryColor={p.border}
                      size="sm"
                    />
                  )}
                  <div className="relative z-10 space-y-1.5">
                    <label className="block text-xs font-medium" style={rsvpLabelStyle}>
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full px-3.5 py-2.5 rounded-lg border text-sm bg-white/70 focus:outline-none focus:ring-2"
                      style={{ borderColor: rsvpBorder, color: rsvpText }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium" style={rsvpLabelStyle}>
                        Kehadiran
                      </label>
                      <select
                        value={rsvpStatus}
                        onChange={(e) => setRsvpStatus(e.target.value as AttendanceStatus)}
                        className="w-full px-3 py-2.5 rounded-lg border text-sm focus:outline-none"
                        style={{ backgroundColor: stationery.rsvpIvoryCard ? '#FFFFFF' : p.surface, borderColor: rsvpBorder, color: rsvpText }}
                      >
                        <option value="Hadir">Hadir</option>
                        <option value="Tidak Hadir">Tidak Hadir</option>
                        <option value="Masih Ragu">Masih Ragu</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium" style={rsvpLabelStyle}>
                        Jumlah Tamu
                      </label>
                      <select
                        value={rsvpCount}
                        onChange={(e) => setRsvpCount(Number(e.target.value))}
                        disabled={rsvpStatus !== 'Hadir'}
                        className="w-full px-3 py-2.5 rounded-lg border text-sm disabled:opacity-45 focus:outline-none"
                        style={{ backgroundColor: stationery.rsvpIvoryCard ? '#FFFFFF' : p.surface, borderColor: rsvpBorder, color: rsvpText }}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} orang
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium" style={rsvpLabelStyle}>
                      Ucapan &amp; Doa
                    </label>
                    <textarea
                      rows={3}
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                      placeholder="Tuliskan doa dan harapan terbaik untuk mempelai..."
                      className="w-full px-3.5 py-2.5 rounded-lg border text-sm bg-white/70 focus:outline-none resize-none"
                      style={{ borderColor: rsvpBorder, color: rsvpText }}
                    />
                  </div>

                  {rsvpError && (
                    <p className="text-xs text-rose-600">{rsvpError}</p>
                  )}
                  {rsvpSuccess && (
                    <p className="text-xs flex items-center gap-1.5" style={{ color: stationery.rsvpIvoryCard ? '#2B5B3F' : accentTextColor }}>
                      <Check className="w-3.5 h-3.5" />
                      Terima kasih, ucapan dan konfirmasi Anda berhasil tersimpan.
                    </p>
                  )}

                  <button
                    type="submit"
                    className={`btn-luxury-sheen w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 ${
                      adatStage ? adatStage.buttonRadiusClass : 'rounded-lg'
                    } text-sm font-medium transition-transform duration-300 hover:scale-[1.01] cursor-pointer`}
                    style={{ backgroundColor: p.accent, color: p.accentInk }}
                  >
                    <Send className="w-4 h-4" />
                    Kirim RSVP &amp; Ucapan
                  </button>
                </form>
                </div>
              );

              if (adatRegion) {
                return (
                  <Adat3DScrollStage
                    mode="depth-zoom"
                    delay={100}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                  >
                    <Adat3DTiltStage
                      region={adatRegion}
                      accentColor={p.accent}
                      ambient={false}
                      gentle
                    >
                      {rsvpForm}
                    </Adat3DTiltStage>
                  </Adat3DScrollStage>
                );
              }

              return (
                <ScrollReveal
                  variant="zoom-soft"
                  delay={100}
                  duration={880}
                  withBlur
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                >
                  {rsvpForm}
                </ScrollReveal>
              );
            })()}

            {/* Wishes Feed */}
            {!blkHidden(secRsvp, 'wishes') && (
            <div className="max-w-lg mx-auto divide-y" style={{ ...borderStyle, ...blkStyle(secRsvp, 'wishes') }}>
              {invitationRsvps.length === 0 ? (
                <ScrollReveal variant="blur-focus" rootRef={observerRootRef} active={isCoverOpen}>
                  <p className="text-center text-xs py-6" style={mutedStyle}>
                    Belum ada ucapan. Jadilah yang pertama memberikan doa terbaik.
                  </p>
                </ScrollReveal>
              ) : (
                invitationRsvps.map((item, idx) => {
                  const wishArticle = (
                    <article className="py-5 space-y-1.5" style={borderStyle}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">{item.guestName}</p>
                        <span className="text-xs" style={mutedStyle}>
                          {item.status}
                          {item.status === 'Hadir' ? ` · ${item.guestCount} tamu` : ''}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm leading-relaxed" style={mutedStyle}>
                        {item.message}
                      </p>
                    </article>
                  );
                  if (adatRegion) {
                    return (
                      <Adat3DScrollStage
                        key={item.id}
                        mode="flip-up"
                        delay={Math.min(idx * 70, 280)}
                        rootRef={observerRootRef}
                        active={isCoverOpen}
                      >
                        {wishArticle}
                      </Adat3DScrollStage>
                    );
                  }
                  return (
                    <ScrollReveal
                      key={item.id}
                      variant="fade-up"
                      delay={Math.min(idx * 70, 280)}
                      duration={720}
                      distance={20}
                      withBlur
                      rootRef={observerRootRef}
                      active={isCoverOpen}
                    >
                      {wishArticle}
                    </ScrollReveal>
                  );
                })
              )}
            </div>
            )}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="rsvp"
              textColor={secRsvp.textColor ?? p.text}
              accentColor={secRsvp.accentColor ?? p.accent}
            />
          </section>
          )}

          </>
          ),
          footer: (
          <>
          {/* Closing Footer */}
          {!secFooter.hidden && (
          <footer
            id="inv-sec-footer"
            className="py-16 text-center border-t space-y-5 relative overflow-hidden"
            style={secBgStyle('footer')}
          >
            {renderSecBgImg('footer')}
            <div className="relative z-10 space-y-5">
            {!blkHidden(secFooter, 'monogram') && (
            <div style={blkStyle(secFooter, 'monogram')} className="space-y-4">
            {adatRegion ? (
              <div className="flex flex-col items-center justify-center">
                <AdatSectionHeaderBadge
                  region={adatRegion}
                  label={adatMeta?.closing}
                  accentColor={p.accent}
                  showMandala
                />
              </div>
            ) : (
              <OrnamentalDivider
                accentColor={p.accent}
                rootRef={observerRootRef}
                active={isCoverOpen}
              />
            )}

            <ScrollReveal
              variant="zoom-soft"
              duration={820}
              withBlur
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <Heart className="w-4 h-4 mx-auto opacity-80" style={{ color: p.accent }} />
            </ScrollReveal>
            <p className={`font-display text-3xl sm:text-4xl ${adatStage ? adatStage.headingClass : ''}`}>
              {secFooter.heading?.trim() || `${invitation.groom.nickname} & ${invitation.bride.nickname}`}
            </p>
            </div>
            )}

            {adatRegion ? (
              <Adat3DScrollStage
                mode="depth-zoom"
                delay={120}
                rootRef={observerRootRef}
                active={isCoverOpen}
                className="space-y-3"
              >
                <div className="space-y-3">
                  {!blkHidden(secFooter, 'note') && (
                  <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: secFooter.mutedColor ?? p.muted, ...blkStyle(secFooter, 'note') }}>
                    {customDesign.footerClosingNote?.trim() || secFooter.description?.trim() || 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.'}
                  </p>
                  )}
                  {adatMeta && (
                    <p
                      className="text-[10px] font-mono-data uppercase tracking-[0.22em] pt-2"
                      style={{ color: secFooter.accentColor ?? p.accent }}
                    >
                      Motif: {adatMeta.motifName}
                    </p>
                  )}
                  {!blkHidden(secFooter, 'brand') && (
                  <p className="text-[11px] pt-4 opacity-60" style={{ color: secFooter.mutedColor ?? p.muted, ...blkStyle(secFooter, 'brand') }}>
                    {customDesign.footerBrandText?.trim() || 'Undangan digital oleh YouthCreative'}
                  </p>
                  )}
                </div>
              </Adat3DScrollStage>
            ) : (
              <ScrollReveal
                variant="blur-focus"
                delay={120}
                duration={900}
                rootRef={observerRootRef}
                active={isCoverOpen}
                className="space-y-3"
              >
                {!blkHidden(secFooter, 'note') && (
                <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: secFooter.mutedColor ?? p.muted, ...blkStyle(secFooter, 'note') }}>
                  {customDesign.footerClosingNote?.trim() || secFooter.description?.trim() || 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.'}
                </p>
                )}
                {adatMeta && (
                  <p
                    className="text-[10px] font-mono-data uppercase tracking-[0.22em] pt-2"
                    style={{ color: secFooter.accentColor ?? p.accent }}
                  >
                    Motif: {adatMeta.motifName}
                  </p>
                )}
                {!blkHidden(secFooter, 'brand') && (
                <p className="text-[11px] pt-4 opacity-60" style={{ color: secFooter.mutedColor ?? p.muted, ...blkStyle(secFooter, 'brand') }}>
                  {customDesign.footerBrandText?.trim() || 'Undangan digital oleh YouthCreative'}
                </p>
                )}
              </ScrollReveal>
            )}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="footer"
              textColor={secFooter.textColor ?? p.text}
              accentColor={secFooter.accentColor ?? p.accent}
            />
          </footer>
          )}
          </>
          ),
          };
          return bodyOrder.map((secId) => (
            <React.Fragment key={secId}>{bodySections[secId]}</React.Fragment>
          ));
          })()}
          </div>
          {adatRegion && (
            <AdatTumpalBand
              region={adatRegion}
              accentColor={p.accent}
              height={22}
            />
          )}
        </div>
      </div>

      {/* Floating Music Control with Acoustic Ripple Rings */}
      <button
        type="button"
        onClick={handleToggleMusic}
        className={`${
          embedded ? 'absolute bottom-4 right-4' : 'fixed bottom-5 right-5'
        } z-30 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full border shadow-md ${
          adatRegion ? '' : 'backdrop-blur-md'
        } transition-transform duration-300 hover:scale-105 cursor-pointer`}
        style={{
          backgroundColor: p.isDark ? 'rgba(20,18,16,0.94)' : 'rgba(255,253,249,0.96)',
          borderColor: isPlaying ? p.accent : adatRegion ? `${p.accent}80` : p.border,
          color: p.text,
        }}
        aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
        title={invitation.music.title}
      >
        {isPlaying && (
          <>
            <span
              className="music-ripple-ring"
              style={{ borderColor: p.accent }}
              aria-hidden="true"
            />
            <span
              className="music-ripple-ring music-ripple-ring-delayed"
              style={{ borderColor: p.accent }}
              aria-hidden="true"
            />
          </>
        )}
        <span className={isPlaying ? 'animate-spin-slow inline-flex' : 'inline-flex'}>
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </span>
        {!embedded && (
          <span className="text-xs font-medium pr-0.5">{isPlaying ? 'Jeda' : 'Musik'}</span>
        )}
      </button>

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
    </div>
  );
};
