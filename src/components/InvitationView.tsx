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
  MessageSquare,
  Pause,
  Play,
  QrCode,
  Send,
  Share2,
  Video,
  X,
} from 'lucide-react';
import { audioEngine } from '../lib/audio';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import {
  buildShareMessage,
  getAutoScrollPxPerSecond,
  getVideoEmbedUrl,
  resolveInvitationFeatures,
} from '../lib/invitationFeatures';
import { resolveThemeStationery } from '../lib/themeStationery';
import {
  buildGoogleCalendarUrl,
  copyTextToClipboard,
  downloadIcsCalendar,
  formatIndonesianDate,
  formatShortDate,
} from '../lib/storage';
import { buildGuestQrPayload, downloadQrTicketPng } from '../lib/qrCheckin';
import { QrCodeImage } from './QrCodeImage';
import type { AttendanceStatus, CanvasSectionId, CustomCanvasElement, Invitation, RsvpEntry, RsvpReply, SectionDesignOverride, ThemeTemplate } from '../types';
import { BlockAnimInner, CanvasElementsOverlay, getBlockTransformStyle, getBlockTypographyStyle, resolveBodySectionOrder } from './CanvasElementRenderer';
import { CustomFeaturePageView } from './CustomFeaturePageView';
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
import { ScrollReveal, ScrollTransitionProvider } from './ScrollReveal';
import { getThemeComponentById } from './themes';
import { parseTargetDateTime } from './themes/shared';
import { LiveCoreThemeEditor, type LiveNodeDescriptor } from './LiveCoreThemeEditor';
import type { LiveNodeOverride } from '../types';

interface InvitationViewProps {
  invitation: Invitation;
  theme: ThemeTemplate;
  guestName: string;
  rsvps: RsvpEntry[];
  onSubmitRsvp: (entry: Omit<RsvpEntry, 'id' | 'createdAt'>) => void;
  onReplyRsvp?: (rsvpId: string, reply: Omit<RsvpReply, 'id' | 'createdAt'>) => void;
  embedded?: boolean;
  externalCoverOpen?: boolean;
  onCoverOpenChange?: (open: boolean) => void;
  externalPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  onNavigateHome?: () => void;
  focusSectionId?: CanvasSectionId | string | null;
  focusTrigger?: number;
  studioInteractive?: boolean;
  studioSelectedSectionId?: CanvasSectionId | string;
  studioSelectedBlockId?: string;
  studioSelectedElementId?: string;
  studioSelectedLiveNodeId?: string;
  studioInlineEditingLiveNodeId?: string;
  studioInlineEditingElementId?: string;
  onStudioSelectBlock?: (sectionId: CanvasSectionId, blockId: string, openCanvasOrQuick?: boolean) => void;
  onStudioSelectElement?: (el: CustomCanvasElement) => void;
  onStudioSelectCustomPageBlock?: (pageId: string, blockId: string, openCanvasOrQuick?: boolean) => void;
  onStudioSelectLiveNode?: (node: LiveNodeDescriptor | null) => void;
  onStudioUpdateLiveNode?: (nodeId: string, patch: Partial<LiveNodeOverride>, recordHistory?: boolean) => void;
  onStudioLiveNodeDoubleClick?: (node: LiveNodeDescriptor) => void;
  onStudioLiveInlineCommit?: (nodeId: string, nextText: string) => void;
  onStudioLiveInlineCancel?: () => void;
  onStudioUpdateElement?: (elId: string, patch: Partial<CustomCanvasElement>, recordHistory?: boolean) => void;
  onStudioElementDoubleClick?: (el: CustomCanvasElement) => void;
  onStudioElementInlineCommit?: (elId: string, nextText: string) => void;
  onStudioElementInlineCancel?: () => void;
  onStudioSelectCustomPage?: (pageId: string) => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function getCountdown(dateStr: string, startTime: string): CountdownParts {
  const target = parseTargetDateTime(dateStr, startTime);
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

export const InvitationView: React.FC<InvitationViewProps> = (props) => {
  const isScratch = props.theme.id.startsWith('theme-scratch-');
  const hasActiveCustomPages = (props.theme.customDesign?.customPages ?? []).some((cp) => !cp.hidden);
  const isViewingCustomPage = Boolean(
    props.focusSectionId?.startsWith('page-') && hasActiveCustomPages && props.embedded && !props.studioInteractive
  );

  // Keep ALL real Core themes (and custom themes derived from them) intact
  // even after live text/photo/color/layout/element/page edits via LiveCoreThemeEditor!
  const shouldUseCoreComponent = !isScratch && !isViewingCustomPage;

  if (shouldUseCoreComponent) {
    const CoreThemeComponent = getThemeComponentById(
      props.theme.id || props.theme.name,
      props.invitation.packageTier
    );

    return (
      <LiveCoreThemeEditor
        theme={props.theme}
        invitation={props.invitation}
        guestName={props.guestName}
        embedded={props.embedded}
        studioInteractive={props.studioInteractive}
        externalCoverOpen={props.externalCoverOpen}
        selectedNodeId={props.studioSelectedLiveNodeId}
        selectedElementId={props.studioSelectedElementId}
        inlineEditingNodeId={props.studioInlineEditingLiveNodeId}
        inlineEditingElementId={props.studioInlineEditingElementId}
        onSelectLiveNode={props.onStudioSelectLiveNode}
        onUpdateLiveNode={props.onStudioUpdateLiveNode}
        onNodeDoubleClick={props.onStudioLiveNodeDoubleClick}
        onInlineCommit={props.onStudioLiveInlineCommit}
        onInlineCancel={props.onStudioLiveInlineCancel}
        onSelectElement={props.onStudioSelectElement}
        onUpdateElement={props.onStudioUpdateElement}
        onElementDoubleClick={props.onStudioElementDoubleClick}
        onElementInlineCommit={props.onStudioElementInlineCommit}
        onElementInlineCancel={props.onStudioElementInlineCancel}
        onSelectCustomPage={props.onStudioSelectCustomPage}
      >
        <CoreThemeComponent
          invitation={props.invitation}
          theme={props.theme}
          guestName={props.guestName}
          rsvps={props.rsvps}
          onSubmitRsvp={props.onSubmitRsvp}
          onReplyRsvp={props.onReplyRsvp}
          embedded={props.embedded}
          externalCoverOpen={props.externalCoverOpen}
          onCoverOpenChange={props.onCoverOpenChange}
          externalPlaying={props.externalPlaying}
          onPlayingChange={props.onPlayingChange}
          scrollContainerRef={props.scrollContainerRef}
          onNavigateHome={props.onNavigateHome}
          focusSectionId={props.focusSectionId}
          focusTrigger={props.focusTrigger}
        />
      </LiveCoreThemeEditor>
    );
  }

  return <LegacyStudioInvitationView {...props} />;
};

const LegacyStudioInvitationView: React.FC<InvitationViewProps> = ({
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
  onNavigateHome,
  focusSectionId,
  focusTrigger,
  studioInteractive = false,
  studioSelectedSectionId,
  studioSelectedBlockId,
  studioSelectedElementId,
  onStudioSelectBlock,
  onStudioSelectElement,
  onStudioSelectCustomPageBlock,
}) => {
  const [internalCoverOpen, setInternalCoverOpen] = useState(false);
  const [internalPlaying, setInternalPlaying] = useState(false);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    getCountdown(invitation.akad.date, invitation.akad.startTime)
  );

  // RSVP form state
  const [rsvpName, setRsvpName] = useState(guestName || '');
  const [rsvpStatus, setRsvpStatus] = useState<AttendanceStatus>('Hadir');
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpSticker, setRsvpSticker] = useState('');
  const [rsvpError, setRsvpError] = useState('');
  const [rsvpSuccess, setRsvpSuccess] = useState(false);

  // Reply state
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState(guestName || '');
  const [replyText, setReplyText] = useState('');
  const [replySticker, setReplySticker] = useState('');
  const [localReplies, setLocalReplies] = useState<Record<string, RsvpReply[]>>({});

  const feat = useMemo(() => resolveInvitationFeatures(invitation), [invitation]);

  const localScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const progressTrackRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressDiamondRef = useRef<HTMLSpanElement | null>(null);
  const heroContentRef = useRef<HTMLDivElement | null>(null);
  const containerRef = scrollContainerRef ?? localScrollRef;
  // IntersectionObserver root is only passed in embedded mode (nested scroller)
  const observerRootRef = embedded ? containerRef : undefined;

  const isCoverHidden = Boolean(theme.customDesign?.sections?.cover?.hidden);
  const isCoverOpen = isCoverHidden
    ? true
    : externalCoverOpen !== undefined
    ? externalCoverOpen
    : internalCoverOpen;
  const isPlaying = externalPlaying !== undefined ? externalPlaying : internalPlaying;

  // Lock background page scroll only while full-page cover gate is closed
  useBodyScrollLock(!embedded && !isCoverHidden && !isCoverOpen);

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

  // Scroll-linked reading progress & hero parallax via direct DOM writes (zero React re-renders during scroll)
  useEffect(() => {
    let rafId: number | null = null;
    const scroller = embedded ? containerRef.current : null;
    const isAdat = Boolean(resolveAdatRegion(theme));

    const updateScrollMetrics = () => {
      rafId = null;
      const top =
        embedded && scroller
          ? scroller.scrollTop
          : window.scrollY || document.documentElement.scrollTop;
      const maxScroll =
        embedded && scroller
          ? Math.max(1, scroller.scrollHeight - scroller.clientHeight)
          : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextProgress = Math.min(1, Math.max(0, top / maxScroll));
      scrollProgressRef.current = nextProgress;

      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${nextProgress.toFixed(4)})`;
      }
      if (progressDiamondRef.current && progressTrackRef.current) {
        const trackWidth = progressTrackRef.current.clientWidth || 0;
        const offsetPx = nextProgress * trackWidth;
        progressDiamondRef.current.style.transform = `translate3d(${offsetPx.toFixed(1)}px, -50%, 0) translateX(-50%) rotate(45deg)`;
        progressDiamondRef.current.style.opacity = nextProgress > 0.01 ? '1' : '0';
      }

      if (heroContentRef.current) {
        if (prefersReducedMotion) {
          heroContentRef.current.style.transform = '';
          heroContentRef.current.style.opacity = '1';
        } else {
          const heroY = Math.min(top, embedded ? 600 : 900);
          heroContentRef.current.style.transform = isAdat
            ? `perspective(1200px) translate3d(0, ${(heroY * -0.16).toFixed(1)}px, ${Math.max(0, 32 - heroY * 0.06).toFixed(1)}px) rotateX(${Math.max(-7, -heroY * 0.014).toFixed(2)}deg)`
            : `translate3d(0, ${(heroY * -0.14).toFixed(1)}px, 0)`;
          heroContentRef.current.style.opacity = String(
            Math.max(0.2, 1 - heroY / (embedded ? 440 : 620)).toFixed(3)
          );
        }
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
  }, [embedded, containerRef, isCoverOpen, invitation.slug, prefersReducedMotion, theme.name, theme.regionLabel]);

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

  // Smooth auto-scroll engine driven by Canva Studio feature config
  useEffect(() => {
    if (!isAutoScrolling || !isCoverOpen || !feat.enableAutoScroll) {
      return;
    }
    const scroller = embedded ? containerRef.current : null;
    const speedPxPerSec = getAutoScrollPxPerSecond(feat.autoScrollSpeed);
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      const delta = speedPxPerSec * dt;

      if (embedded && scroller) {
        const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        if (scroller.scrollTop >= maxTop - 1) {
          setIsAutoScrolling(false);
          return;
        }
        scroller.scrollTop = Math.min(maxTop, scroller.scrollTop + delta);
      } else {
        const maxTop = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const current = window.scrollY || document.documentElement.scrollTop;
        if (current >= maxTop - 1) {
          setIsAutoScrolling(false);
          return;
        }
        window.scrollTo({ top: Math.min(maxTop, current + delta), behavior: 'auto' });
      }

      rafId = window.requestAnimationFrame(step);
    };

    const stopOnUserInteraction = () => setIsAutoScrolling(false);
    const eventTarget: EventTarget = embedded && scroller ? scroller : window;
    eventTarget.addEventListener('wheel', stopOnUserInteraction, { passive: true });
    eventTarget.addEventListener('touchstart', stopOnUserInteraction, { passive: true });

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      eventTarget.removeEventListener('wheel', stopOnUserInteraction);
      eventTarget.removeEventListener('touchstart', stopOnUserInteraction);
    };
  }, [isAutoScrolling, isCoverOpen, embedded, containerRef, feat.enableAutoScroll, feat.autoScrollSpeed]);

  useEffect(() => {
    if (!focusSectionId || focusSectionId === 'cover' || !isCoverOpen) return;

    const candidateSuffixes: string[] = (() => {
      switch (focusSectionId) {
        case 'maps':
          return ['maps', 'events'];
        case 'livestream':
          return ['livestream', 'qr', 'events'];
        case 'qr':
          return ['qr', 'events'];
        case 'story':
          return ['story', 'gallery'];
        case 'envelope':
          return ['gift', 'envelope'];
        case 'reply':
          return ['rsvp'];
        default:
          return [focusSectionId];
      }
    })();

    const scrollToTarget = () => {
      const scroller = embedded ? containerRef.current : null;
      const findTarget = (): HTMLElement | null => {
        if (focusSectionId.startsWith('page-')) {
          const direct =
            (scroller?.querySelector(`#${CSS.escape(focusSectionId)}`) as HTMLElement | null) ??
            (scroller?.querySelector(`#${CSS.escape(`inv-sec-${focusSectionId}`)}`) as HTMLElement | null) ??
            document.getElementById(focusSectionId) ??
            document.getElementById(`inv-sec-${focusSectionId}`);
          if (direct) return direct;
        }
        for (const suffix of candidateSuffixes) {
          const domId = `inv-sec-${suffix}`;
          const el =
            (scroller?.querySelector(`#${CSS.escape(domId)}`) as HTMLElement | null) ??
            document.getElementById(domId);
          if (el) return el;
        }
        return null;
      };

      const targetEl = findTarget();
      if (!targetEl) return;

      if (embedded && scroller) {
        const scrollerRect = scroller.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const top = Math.max(0, scroller.scrollTop + (targetRect.top - scrollerRect.top) - 16);
        scroller.scrollTo({ top, behavior: 'smooth' });
      } else {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    const rafId = window.requestAnimationFrame(scrollToTarget);
    const timerId = window.setTimeout(scrollToTarget, 180);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [focusSectionId, focusTrigger, isCoverOpen, embedded, containerRef]);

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
    if (s.hideBgImage || !s.bgImageUrl?.trim()) return null;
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
  const secShowOrnaments = (s: SectionDesignOverride): boolean =>
    !(customDesign.hideAllOrnaments || s.hideOrnaments);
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
  const blk = (s: SectionDesignOverride, id: string) => s.blocks?.[id];
  const blkStyle = (s: SectionDesignOverride, id: string): React.CSSProperties =>
    getBlockTransformStyle(s.blocks?.[id]);
  const blkTypo = (s: SectionDesignOverride, id: string): React.CSSProperties =>
    getBlockTypographyStyle(s.blocks?.[id]);
  const blkSurf = (
    s: SectionDesignOverride,
    id: string,
    defaultBg?: string,
    defaultBorder?: string
  ): React.CSSProperties => {
    const t = s.blocks?.[id];
    const hasCustomSurface = Boolean(t?.bgColor || t?.borderColor || typeof t?.borderRadius === 'number');
    return {
      ...(t?.bgColor ? { backgroundColor: t.bgColor } : defaultBg ? { backgroundColor: defaultBg } : {}),
      ...(t?.borderColor ? { borderColor: t.borderColor } : defaultBorder ? { borderColor: defaultBorder } : {}),
      ...(t?.borderColor && !defaultBorder ? { borderWidth: '1px', borderStyle: 'solid' } : {}),
      ...(typeof t?.borderRadius === 'number' ? { borderRadius: `${t.borderRadius}px` } : {}),
      ...(hasCustomSurface && !defaultBg ? { padding: '6px 10px' } : {}),
    };
  };
  const blkHidden = (s: SectionDesignOverride, id: string): boolean =>
    Boolean(s.blocks?.[id]?.hidden);
  const studioBlkProps = (sectionId: CanvasSectionId, blockId: string, baseClass = '', allowButtonPassthrough = false) => {
    if (!studioInteractive) {
      return baseClass ? { className: baseClass } : {};
    }
    const isSel = studioSelectedSectionId === sectionId && studioSelectedBlockId === blockId;
    const interactiveCls = isSel
      ? 'ring-2 ring-[#00c4cc] ring-offset-2 rounded-lg cursor-pointer transition-shadow'
      : 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#00c4cc]/70 rounded-lg cursor-pointer transition-shadow';
    return {
      className: `${baseClass} ${interactiveCls}`.trim(),
      onClick: (e: React.MouseEvent) => {
        const target = e.target as HTMLElement;
        if (target.closest('a')) e.preventDefault();
        if (allowButtonPassthrough && target.closest('button')) return;
        e.stopPropagation();
        onStudioSelectBlock?.(sectionId, blockId, false);
      },
      onDoubleClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        onStudioSelectBlock?.(sectionId, blockId, true);
      },
    };
  };
  const studioOverlayProps = studioInteractive
    ? {
        interactive: true,
        selectedElementId: studioSelectedElementId,
        onSelectElement: onStudioSelectElement,
      }
    : {};
  const bodyOrder = resolveBodySectionOrder(customDesign.sectionOrder);

  const adatRegion = resolveAdatRegion(theme);
  const adatMeta = adatRegion ? ADAT_CULTURAL_META[adatRegion] : undefined;
  const adatStage = adatRegion ? getAdatStageConfig(adatRegion) : undefined;
  const adatCardPattern = adatRegion
    ? getRegionalPatternCss(adatRegion, p.accent, p.isDark, 'subtle')
    : undefined;
  const displayGuest = guestName.trim() || 'Tamu Undangan';

  const qrPayload = useMemo(
    () => buildGuestQrPayload(invitation.slug, displayGuest),
    [invitation.slug, displayGuest]
  );
  const [downloadingTicket, setDownloadingTicket] = useState(false);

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
    if (feat.showMusic) {
      const started = audioEngine.start(invitation.music.preset, invitation.music.customUrl);
      if (started) {
        setPlaying(true);
      }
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

  const handleQuickShare = async () => {
    const shareUrl = `${window.location.origin}/${invitation.slug}`;
    const shareText = buildShareMessage(feat.shareMessageTemplate, invitation, shareUrl);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Undangan ${invitation.groom.nickname} & ${invitation.bride.nickname}`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy if dismissed or unavailable
      }
    }
    const ok = await copyTextToClipboard(shareText);
    setShareFeedback(ok ? 'Tautan disalin!' : 'Gagal menyalin');
    window.setTimeout(() => setShareFeedback(null), 2200);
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
      ...(feat.allowWishStickers && rsvpSticker ? { sticker: rsvpSticker } : {}),
    });

    setRsvpMessage('');
    setRsvpSticker('');
    setRsvpSuccess(true);
    window.setTimeout(() => setRsvpSuccess(false), 3500);
  };

  const handleReplySubmit = (rsvpId: string, e: React.FormEvent) => {
    e.preventDefault();
    const author = replyAuthor.trim() || guestName.trim() || 'Tamu';
    const message = replyText.trim();
    if (!message) return;

    const payload: Omit<RsvpReply, 'id' | 'createdAt'> = {
      authorName: author,
      message,
      ...(feat.allowWishStickers && replySticker ? { sticker: replySticker } : {}),
    };

    if (onReplyRsvp) {
      onReplyRsvp(rsvpId, payload);
    } else {
      const localItem: RsvpReply = {
        ...payload,
        id: `local-reply-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setLocalReplies((prev) => ({
        ...prev,
        [rsvpId]: [...(prev[rsvpId] ?? []), localItem],
      }));
    }

    setReplyText('');
    setReplySticker('');
    setReplyingToId(null);
  };

  const handleScrollToSection = (sectionId: CanvasSectionId) => {
    const targetId = `inv-sec-${sectionId}`;
    const scroller = embedded ? containerRef.current : null;
    if (sectionId === 'cover') {
      setCoverOpen(false);
      return;
    }
    if (embedded && scroller) {
      const el = scroller.querySelector(`#${targetId}`);
      if (el instanceof HTMLElement) {
        scroller.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
      }
    } else {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleScrollDownFromHero = () => handleScrollToSection('quote');

  const widgetOverlayProps = {
    invitation,
    theme,
    guestName: displayGuest,
    isPlaying,
    isAutoScrolling,
    onToggleMusic: handleToggleMusic,
    onToggleAutoScroll: () => setIsAutoScrolling((prev) => !prev),
    onQuickShare: () => void handleQuickShare(),
    onScrollToSection: handleScrollToSection,
  };

  const rootHeightClass = embedded
    ? 'h-full relative overflow-hidden'
    : 'min-h-[100dvh] relative overflow-x-clip';
  const accentTextColor = p.isDark ? p.accent : p.text;
  const mutedStyle = { color: p.muted };
  const borderStyle = { borderColor: p.border };

  const googleCalendarUrl = buildGoogleCalendarUrl(invitation);

  const coverTransitionStyle: React.CSSProperties = prefersReducedMotion
    ? { opacity: isCoverOpen ? 0 : 1, pointerEvents: isCoverOpen ? 'none' : 'auto' }
    : {
        opacity: isCoverOpen ? 0 : 1,
        transform: isCoverOpen ? 'scale(1.04) translate3d(0, -14px, 0)' : 'scale(1) translate3d(0, 0, 0)',
        pointerEvents: isCoverOpen ? 'none' : 'auto',
        transition:
          'opacity 560ms cubic-bezier(0.22, 1, 0.36, 1), transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
      };

  const coupleInitials = `${(invitation.groom.nickname[0] ?? 'A').toUpperCase()} & ${(
    invitation.bride.nickname[0] ?? 'B'
  ).toUpperCase()}`;

  return (
    <ScrollTransitionProvider transition={customDesign.scrollTransition}>
    <div
      className={rootHeightClass}
      style={{ backgroundColor: p.bg, color: p.text }}
    >
      {/* Subtle Ambient Theme Motion Engine */}
      {(isCoverOpen || customDesign.enableAmbientOnCover) && (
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
        ref={progressTrackRef}
        className={`${embedded ? 'absolute' : 'fixed'} top-0 left-0 right-0 h-[2.5px] z-30 pointer-events-none transition-opacity duration-500 ${
          isCoverOpen ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      >
        <div
          ref={progressFillRef}
          className="h-full w-full origin-left"
          style={{
            background: `linear-gradient(to right, ${p.accent}66, ${p.accent})`,
            transform: 'scaleX(0)',
          }}
        />
        <span
          ref={progressDiamondRef}
          className="absolute top-1/2 left-0 w-2 h-2 block shadow-sm"
          style={{
            transform: 'translate3d(0px, -50%, 0) translateX(-50%) rotate(45deg)',
            backgroundColor: p.accent,
            opacity: 0,
            transition: 'opacity 200ms ease',
          }}
        />
      </div>

      {/* Opening Cover Screen — matched identically to catalog mockup stationery */}
      {!isCoverHidden && (
      <div
        className={`${embedded ? 'absolute' : 'fixed'} inset-0 z-40 overflow-hidden`}
        style={coverTransitionStyle}
        aria-hidden={isCoverOpen}
      >
        <div className="relative z-40 w-full h-full">
        {(() => {
          const formattedDate = formatShortDate(invitation.akad.date);

          const coverBtnBlock = blk(secCover, 'button');
          const openButton = (roundedClass = 'rounded-full') => (
            <button
              type="button"
              onClick={handleOpenInvitation}
              className={`btn-luxury-sheen inline-flex items-center justify-center gap-2.5 px-7 py-3 ${roundedClass} text-sm font-medium shadow-md transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap border border-white/25`}
              style={{
                backgroundColor: coverBtnBlock?.bgColor ?? secCover.accentColor ?? p.accent,
                color: coverBtnBlock?.color ?? p.accentInk,
                ...(coverBtnBlock?.borderColor ? { borderColor: coverBtnBlock.borderColor } : {}),
                ...(typeof coverBtnBlock?.borderRadius === 'number'
                  ? { borderRadius: `${coverBtnBlock.borderRadius}px` }
                  : {}),
                ...blkTypo(secCover, 'button'),
              }}
            >
              <MailOpen className="w-4 h-4" strokeWidth={1.75} style={coverBtnBlock?.hideIcon ? { display: 'none' } : undefined} />
              {coverBtnBlock?.text?.trim() || customDesign.coverButtonLabel?.trim() || 'Buka Undangan'}
            </button>
          );

          const coverBgSrc = secCover.hideBgImage
            ? ''
            : secCover.bgImageUrl?.trim() || (customDesign.blankBackdrop ? '' : stationery.backdropImg);

          return (
            <div
              className="relative w-full h-full flex flex-col items-center justify-between text-center overflow-hidden"
              style={{
                backgroundColor: secCover.bgColor ?? p.bg,
                color: secCover.textColor ?? p.text,
              }}
            >
              {/* Full-bleed framed stationery illustration matching catalog mockup */}
              {coverBgSrc && (
                <>
                  <img
                    src={coverBgSrc}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
                    style={{ opacity: secCover.bgOpacity ?? 1 }}
                  />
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
                </>
              )}

              <div
                className={`relative z-10 w-full h-full max-w-md mx-auto flex flex-col items-center justify-between ${
                  embedded ? 'px-7 py-10' : 'px-8 py-14 sm:py-16'
                }`}
              >
                {/* Top eyebrow */}
                {!blkHidden(secCover, 'eyebrow') && (
                <div style={{ ...blkStyle(secCover, 'eyebrow'), ...blkSurf(secCover, 'eyebrow') }} {...studioBlkProps('cover', 'eyebrow', 'space-y-1 pt-2')}>
                  <BlockAnimInner block={blk(secCover, 'eyebrow')}>
                  <p
                    className="text-[10px] font-mono-data uppercase tracking-[0.26em] font-medium"
                    style={{ color: blk(secCover, 'eyebrow')?.color ?? secCover.accentColor ?? p.accent, ...blkTypo(secCover, 'eyebrow') }}
                  >
                    {blk(secCover, 'eyebrow')?.text?.trim() || secCover.eyebrow?.trim() || stationery.coverEyebrow}
                  </p>
                  {(stationery.variant === 'floral' || blk(secCover, 'eyebrow')?.subtext?.trim()) && (
                    <p
                      className="font-display italic text-3xl sm:text-4xl font-medium tracking-wide pt-1"
                      style={{ color: blk(secCover, 'eyebrow')?.color ?? p.text, fontFamily: blk(secCover, 'eyebrow')?.fontFamily }}
                    >
                      {blk(secCover, 'eyebrow')?.subtext?.trim() || coupleInitials}
                    </p>
                  )}
                  </BlockAnimInner>
                </div>
                )}

                {/* Signature centerpiece matching catalog mockup */}
                <div className="flex flex-col items-center justify-center my-auto space-y-4 w-full">
                  {!blkHidden(secCover, 'portrait') && (() => {
                    const pBlk = blk(secCover, 'portrait');
                    const coverPortraitSrc = pBlk?.imageUrl?.trim() || invitation.heroPhoto;
                    const coverRadius = typeof pBlk?.borderRadius === 'number' ? { borderRadius: `${pBlk.borderRadius}px` } : undefined;
                    return (
                  <div style={blkStyle(secCover, 'portrait')} {...studioBlkProps('cover', 'portrait')}>
                  <BlockAnimInner block={blk(secCover, 'portrait')} fallbackAnimation={customDesign.photoMotion}>
                  {stationery.portraitFrameStyle === 'pavilion' && stationery.pavilionImg && !pBlk?.imageUrl?.trim() ? (
                    <div className={`${embedded ? 'w-52' : 'w-64 sm:w-72'} mx-auto overflow-hidden`} style={{ ...(pBlk?.bgColor ? { backgroundColor: pBlk.bgColor } : {}), ...coverRadius }}>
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
                        background: pBlk?.borderColor || `linear-gradient(145deg, ${p.accent} 0%, #E7D2A2 50%, ${p.accent} 100%)`,
                        ...coverRadius,
                      }}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden border-2 border-[#FFFDF8]" style={{ ...(pBlk?.bgColor ? { backgroundColor: pBlk.bgColor } : {}), ...coverRadius }}>
                        <ResilientImage
                          src={coverPortraitSrc}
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
                        background: pBlk?.borderColor || 'linear-gradient(180deg, #F3DFA8 0%, #C7A463 60%, #7F6331 100%)',
                        ...coverRadius,
                      }}
                    >
                      <div className="w-full h-full rounded-t-full overflow-hidden bg-[#0F1D33]" style={{ ...(pBlk?.bgColor ? { backgroundColor: pBlk.bgColor } : {}), ...coverRadius }}>
                        <ResilientImage
                          src={coverPortraitSrc}
                          alt={`Potret ${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                          className="w-full h-full object-cover"
                          fallbackBg={p.surfaceAlt}
                          fallbackText={p.muted}
                        />
                      </div>
                    </div>
                  ) : stationery.portraitFrameStyle === 'none' ? (
                    <div
                      className={`${embedded ? 'w-36 h-44' : 'w-44 h-52 sm:w-48 sm:h-56'} rounded-2xl overflow-hidden shadow-sm`}
                      style={{
                        backgroundColor: pBlk?.bgColor ?? p.surface,
                        ...coverRadius,
                      }}
                    >
                      <div className="w-full h-full rounded-2xl overflow-hidden" style={coverRadius}>
                        <ResilientImage
                          src={coverPortraitSrc}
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
                        border: `1.5px solid ${pBlk?.borderColor ?? p.border}`,
                        backgroundColor: pBlk?.bgColor ?? p.surface,
                        ...coverRadius,
                      }}
                    >
                      <div className="w-full h-full rounded-t-full overflow-hidden" style={coverRadius}>
                        <ResilientImage
                          src={coverPortraitSrc}
                          alt={`Potret ${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                          className="w-full h-full object-cover"
                          fallbackBg={p.surfaceAlt}
                          fallbackText={p.muted}
                        />
                      </div>
                    </div>
                  )}
                  </BlockAnimInner>
                  </div>
                    );
                  })()}

                  {!blkHidden(secCover, 'coupleName') && (
                  <div style={{ ...blkStyle(secCover, 'coupleName'), ...blkSurf(secCover, 'coupleName') }} {...studioBlkProps('cover', 'coupleName', 'space-y-1.5')}>
                    <BlockAnimInner block={blk(secCover, 'coupleName')}>
                    <h1
                      className={`font-display leading-[1.08] tracking-wide font-semibold ${
                        embedded ? 'text-3xl' : 'text-4xl sm:text-5xl'
                      }`}
                      style={{ color: blk(secCover, 'coupleName')?.color ?? (p.isDark ? '#F7F2E8' : p.text), ...blkTypo(secCover, 'coupleName') }}
                    >
                      {blk(secCover, 'coupleName')?.text?.trim() ? (
                        blk(secCover, 'coupleName')!.text
                      ) : (
                        <>
                          {invitation.groom.nickname}{' '}
                          <span className="italic font-normal" style={{ color: blk(secCover, 'coupleName')?.color ?? p.accent }}>
                            &amp;
                          </span>{' '}
                          {invitation.bride.nickname}
                        </>
                      )}
                    </h1>
                    <p
                      className="font-mono-data text-xs tracking-[0.2em]"
                      style={{ color: blk(secCover, 'coupleName')?.color ?? (p.isDark ? '#D4AF6A' : p.muted), fontFamily: blk(secCover, 'coupleName')?.fontFamily }}
                    >
                      {blk(secCover, 'coupleName')?.subtext?.trim() || formattedDate}
                    </p>
                    </BlockAnimInner>
                  </div>
                  )}
                </div>

                {/* Guest greeting & Open button */}
                <div className="w-full space-y-3 pb-1">
                  {!blkHidden(secCover, 'guest') && (
                  <div
                    style={{
                      borderColor: blk(secCover, 'guest')?.borderColor ?? `${secCover.accentColor ?? p.accent}55`,
                      ...(blk(secCover, 'guest')?.bgColor ? { backgroundColor: blk(secCover, 'guest')!.bgColor } : {}),
                      ...(typeof blk(secCover, 'guest')?.borderRadius === 'number' ? { borderRadius: `${blk(secCover, 'guest')!.borderRadius}px` } : {}),
                      ...blkStyle(secCover, 'guest'),
                    }}
                    {...studioBlkProps('cover', 'guest', 'w-full border-t pt-3 space-y-0.5')}
                  >
                    <BlockAnimInner block={blk(secCover, 'guest')}>
                    <p className="text-[11px]" style={{ color: blk(secCover, 'guest')?.color ?? secCover.mutedColor ?? p.muted, fontFamily: blk(secCover, 'guest')?.fontFamily }}>
                      {blk(secCover, 'guest')?.text?.trim() || customDesign.coverGreetingLabel?.trim() || 'Kepada Yth.'}
                    </p>
                    <p className="font-display text-xl font-medium break-words" style={blkTypo(secCover, 'guest')}>
                      {blk(secCover, 'guest')?.subtext?.trim() || displayGuest}
                    </p>
                    </BlockAnimInner>
                  </div>
                  )}
                  {!blkHidden(secCover, 'button') && (
                  <div style={blkStyle(secCover, 'button')} {...studioBlkProps('cover', 'button', 'pt-0.5', true)}>
                    <BlockAnimInner block={blk(secCover, 'button')}>
                      {openButton(stationery.coverButtonRounded)}
                    </BlockAnimInner>
                  </div>
                  )}
                </div>
              </div>

              {/* Custom elements added & positioned in Canva Studio */}
              <CanvasElementsOverlay
                elements={customElements}
                sectionId="cover"
                textColor={secCover.textColor ?? p.text}
                accentColor={secCover.accentColor ?? p.accent}
                {...widgetOverlayProps}
                {...studioOverlayProps}
              />
            </div>
          );
        })()}
        </div>
      </div>
      )}

      {/* Main Scrollable Invitation Body */}
      <div
        ref={containerRef}
        className={`${
          embedded
            ? 'h-full overflow-y-auto overflow-x-hidden preview-scroll modal-scroll'
            : 'min-h-[100dvh] overflow-x-clip'
        } relative z-10 transition-opacity duration-500 ${isCoverOpen ? 'opacity-100' : 'opacity-0'}`}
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
        {!secHero.hidden && (() => {
          const heroBgSrc = secHero.hideBgImage
            ? ''
            : secHero.bgImageUrl?.trim() || (customDesign.blankBackdrop ? '' : stationery.backdropImg);
          return (
        <section
          id="inv-sec-hero"
          className={`relative w-full flex flex-col items-center justify-center text-center overflow-hidden ${
            embedded ? 'min-h-[560px]' : 'min-h-[92dvh]'
          }`}
          style={{
            backgroundColor: secHero.bgColor ?? p.bg,
            color: secHero.textColor ?? p.text,
          }}
        >
          {heroBgSrc && (
            <>
              <img
                src={heroBgSrc}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
                style={{ opacity: secHero.bgOpacity ?? 0.95 }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: p.isDark
                    ? 'radial-gradient(ellipse at 50% 48%, rgba(15,29,51,0.45) 0%, rgba(15,29,51,0.18) 65%, rgba(15,29,51,0.65) 100%)'
                    : 'radial-gradient(ellipse at 50% 48%, rgba(255,253,248,0.64) 0%, rgba(255,253,248,0.22) 65%, transparent 100%)',
                }}
              />
            </>
          )}

          <div
            ref={heroContentRef}
            className={`relative z-10 max-w-2xl mx-auto px-6 ${
              embedded ? 'py-14' : 'py-24'
            } space-y-4 flex flex-col items-center`}
            style={{ color: p.text }}
          >
            {!blkHidden(secHero, 'portrait') && (() => {
              const hpBlk = blk(secHero, 'portrait');
              const heroRadius = typeof hpBlk?.borderRadius === 'number' ? { borderRadius: `${hpBlk.borderRadius}px` } : undefined;
              return (
            <div style={blkStyle(secHero, 'portrait')} {...studioBlkProps('hero', 'portrait')}>
            <BlockAnimInner block={blk(secHero, 'portrait')} fallbackAnimation={customDesign.photoMotion} active={isCoverOpen}>
            {!hpBlk?.imageUrl?.trim() && stationery.pavilionImg ? (
              <div className={`${embedded ? 'w-48' : 'w-64 sm:w-72'} mx-auto mb-1 overflow-hidden`} style={{ ...(hpBlk?.bgColor ? { backgroundColor: hpBlk.bgColor } : {}), ...heroRadius }}>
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
                  border: `1.5px solid ${hpBlk?.borderColor ?? p.accent}`,
                  backgroundColor: hpBlk?.bgColor ?? (p.isDark ? '#0F1D33' : p.surface),
                  ...heroRadius,
                }}
              >
                <div className="w-full h-full rounded-t-full overflow-hidden" style={heroRadius}>
                  <ResilientImage
                    src={hpBlk?.imageUrl?.trim() || invitation.heroPhoto}
                    alt={`Foto ${invitation.groom.nickname} dan ${invitation.bride.nickname}`}
                    className="w-full h-full object-cover"
                    fallbackBg={p.surfaceAlt}
                    fallbackText={p.muted}
                  />
                </div>
              </div>
            )}
            </BlockAnimInner>
            </div>
              );
            })()}

            {!blkHidden(secHero, 'eyebrow') && (
            <div style={blkStyle(secHero, 'eyebrow')} {...studioBlkProps('hero', 'eyebrow')}>
            <BlockAnimInner block={blk(secHero, 'eyebrow')} active={isCoverOpen}>
            <ScrollReveal
              variant="blur-focus"
              delay={120}
              duration={850}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <p
                className="text-xs tracking-[0.24em] uppercase font-medium"
                style={{ color: blk(secHero, 'eyebrow')?.color ?? secHero.accentColor ?? p.accent, ...blkSurf(secHero, 'eyebrow'), ...blkTypo(secHero, 'eyebrow') }}
              >
                {blk(secHero, 'eyebrow')?.text?.trim() || secHero.eyebrow?.trim() || stationery.coverEyebrow}
              </p>
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}

            {!blkHidden(secHero, 'coupleName') && (
            <div style={{ ...blkStyle(secHero, 'coupleName'), ...blkSurf(secHero, 'coupleName') }} {...studioBlkProps('hero', 'coupleName', 'space-y-3')}>
            <BlockAnimInner block={blk(secHero, 'coupleName')} active={isCoverOpen}>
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
                style={{ color: blk(secHero, 'coupleName')?.color ?? secHero.textColor ?? p.text, ...blkTypo(secHero, 'coupleName') }}
              >
                {blk(secHero, 'coupleName')?.text?.trim() ? (
                  blk(secHero, 'coupleName')!.text
                ) : (
                  <>
                    {invitation.groom.nickname} <span className="italic font-normal">&amp;</span>{' '}
                    {invitation.bride.nickname}
                  </>
                )}
              </h2>
            </ScrollReveal>

            {secShowOrnaments(secHero) && !blk(secHero, 'coupleName')?.hideIcon && (
              <OrnamentalDivider
                accentColor={blk(secHero, 'coupleName')?.color ?? secHero.accentColor ?? p.accent}
                rootRef={observerRootRef}
                active={isCoverOpen}
                className="py-1"
              />
            )}
            </BlockAnimInner>
            </div>
            )}

            {!blkHidden(secHero, 'date') && (
            <div style={{ ...blkStyle(secHero, 'date'), ...blkSurf(secHero, 'date') }} {...studioBlkProps('hero', 'date')}>
            <BlockAnimInner block={blk(secHero, 'date')} active={isCoverOpen}>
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
                  style={{ color: blk(secHero, 'date')?.color ?? secHero.textColor ?? p.text, ...blkTypo(secHero, 'date') }}
                >
                  {blk(secHero, 'date')?.text?.trim() || formatIndonesianDate(invitation.akad.date)}
                </p>
                <p
                  className="text-xs"
                  style={{ color: blk(secHero, 'date')?.color ?? secHero.mutedColor ?? p.muted, fontFamily: blk(secHero, 'date')?.fontFamily }}
                >
                  {blk(secHero, 'date')?.subtext?.trim() || invitation.akad.venue}
                </p>
              </div>
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}

            {!blkHidden(secHero, 'scrollHint') && (
            <div style={blkStyle(secHero, 'scrollHint')} {...studioBlkProps('hero', 'scrollHint')}>
            <BlockAnimInner block={blk(secHero, 'scrollHint')} active={isCoverOpen}>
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
                style={{ color: blk(secHero, 'scrollHint')?.color ?? secHero.textColor ?? p.text, ...blkSurf(secHero, 'scrollHint'), ...blkTypo(secHero, 'scrollHint') }}
                aria-label="Gulir ke bawah"
              >
                <span className="text-[11px] tracking-[0.2em] uppercase">
                  {blk(secHero, 'scrollHint')?.text?.trim() || 'Gulir'}
                </span>
                {!blk(secHero, 'scrollHint')?.hideIcon && (
                  <ChevronDown className="w-4 h-4 animate-float-gentle" />
                )}
              </button>
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}
          </div>
          <CanvasElementsOverlay
            elements={customElements}
            sectionId="hero"
            textColor={secHero.textColor ?? p.text}
            accentColor={secHero.accentColor ?? p.accent}
            {...widgetOverlayProps}
            {...studioOverlayProps}
          />
        </section>
          );
        })()}

        {/* Inner Container for Sections 2 - 8 */}
        <div className="relative overflow-x-clip" style={{ backgroundColor: p.bg }}>
          {stationery.backdropImg && (
            <img
              src={stationery.backdropImg}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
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
              const showQuoteOrn = secShowOrnaments(secQuote);
              const quoteCard = (
                <div
                  className={`max-w-xl mx-auto space-y-6 relative overflow-hidden ${
                    adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass} p-7 pt-10 sm:p-11 sm:pt-12 shadow-lg` : (secQuote.cardBg || secQuote.cardBorderColor ? 'rounded-2xl border p-7 sm:p-10 shadow-md' : '')
                  }`}
                  style={
                    adatRegion || secQuote.cardBg || secQuote.cardBorderColor
                      ? {
                          backgroundColor: secQuote.cardBg ?? p.surface,
                          borderColor: secQuote.cardBorderColor ?? `${p.accent}99`,
                          ...(adatRegion && showQuoteOrn ? (adatCardPattern ?? {}) : {}),
                        }
                      : undefined
                  }
                >
                  {adatRegion && showQuoteOrn && (
                    <AdatCornerFrame
                      region={adatRegion}
                      accentColor={p.accent}
                      secondaryColor={p.border}
                      size="md"
                    />
                  )}
                  <div className="relative z-10 space-y-5">
                  {!blkHidden(secQuote, 'eyebrow') && (
                  <div style={{ ...blkStyle(secQuote, 'eyebrow'), ...blkSurf(secQuote, 'eyebrow') }} {...studioBlkProps('quote', 'eyebrow')}>
                  <BlockAnimInner block={blk(secQuote, 'eyebrow')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                  {adatRegion && showQuoteOrn && !blk(secQuote, 'eyebrow')?.hideIcon ? (
                    <div className="flex items-center justify-center">
                      <AdatSectionHeaderBadge
                        region={adatRegion}
                        label={blk(secQuote, 'eyebrow')?.text?.trim() || secQuote.eyebrow?.trim() || adatMeta?.motifName}
                        accentColor={blk(secQuote, 'eyebrow')?.color ?? secQuote.accentColor ?? p.accent}
                        showMandala
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {showQuoteOrn && !blk(secQuote, 'eyebrow')?.hideIcon && (
                        <OrnamentalDivider
                          accentColor={blk(secQuote, 'eyebrow')?.color ?? secQuote.accentColor ?? p.accent}
                          rootRef={observerRootRef}
                          active={isCoverOpen}
                        />
                      )}
                      {(blk(secQuote, 'eyebrow')?.text?.trim() || secQuote.eyebrow?.trim()) && (
                        <p
                          className="text-xs font-mono-data uppercase tracking-[0.22em]"
                          style={{ color: blk(secQuote, 'eyebrow')?.color ?? secQuote.accentColor ?? p.accent, ...blkTypo(secQuote, 'eyebrow') }}
                        >
                          {blk(secQuote, 'eyebrow')?.text?.trim() || secQuote.eyebrow}
                        </p>
                      )}
                    </div>
                  )}
                  </BlockAnimInner>
                  </div>
                  )}

                  {!blkHidden(secQuote, 'text') && (
                  <div style={{ ...blkStyle(secQuote, 'text'), ...blkSurf(secQuote, 'text') }} {...studioBlkProps('quote', 'text')}>
                  <BlockAnimInner block={blk(secQuote, 'text')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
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
                      style={blkTypo(secQuote, 'text')}
                    >
                      &ldquo;{blk(secQuote, 'text')?.text?.trim() || secQuote.description?.trim() || invitation.quote.text}&rdquo;
                    </blockquote>
                  </ScrollReveal>
                  </BlockAnimInner>
                  </div>
                  )}

                  {!blkHidden(secQuote, 'source') && (
                  <div style={{ ...blkStyle(secQuote, 'source'), ...blkSurf(secQuote, 'source') }} {...studioBlkProps('quote', 'source')}>
                  <BlockAnimInner block={blk(secQuote, 'source')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                  <ScrollReveal
                    variant="fade-up"
                    delay={240}
                    duration={750}
                    distance={16}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                    withBlur
                  >
                    <p
                      className="text-xs tracking-[0.2em] uppercase"
                      style={{ color: blk(secQuote, 'source')?.color ?? secQuote.mutedColor ?? p.muted, ...blkTypo(secQuote, 'source') }}
                    >
                      {blk(secQuote, 'source')?.text?.trim() || secQuote.heading?.trim() || invitation.quote.source}
                    </p>
                  </ScrollReveal>
                  </BlockAnimInner>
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
              {...widgetOverlayProps}
              {...studioOverlayProps}
            />
          </section>
          )}

          {adatRegion && secShowOrnaments(secQuote) && (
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
            <div style={{ ...blkStyle(secCouple, 'header'), ...blkSurf(secCouple, 'header') }} {...studioBlkProps('couple', 'header')}>
            <BlockAnimInner block={blk(secCouple, 'header')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
            <ScrollReveal
              variant="blur-focus"
              duration={880}
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center max-w-lg mx-auto space-y-2.5 mb-12"
            >
              <p
                className="text-xs tracking-[0.22em] uppercase"
                style={{ color: blk(secCouple, 'header')?.color ?? secCouple.accentColor ?? p.accent, fontFamily: blk(secCouple, 'header')?.fontFamily }}
              >
                {blk(secCouple, 'header')?.subtext?.trim() || secCouple.eyebrow?.trim() || (adatMeta ? adatMeta.coupleHeading : 'Mempelai')}
              </p>
              <h3
                className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}
                style={blkTypo(secCouple, 'header')}
              >
                {blk(secCouple, 'header')?.text?.trim() || secCouple.heading?.trim() || (adatMeta ? adatMeta.greeting : "Assalamu’alaikum & Salam Sejahtera")}
              </h3>
              {adatRegion && secShowOrnaments(secCouple) && (
                <AdatSectionDivider
                  region={adatRegion}
                  accentColor={secCouple.accentColor ?? p.accent}
                  compact
                  className="py-1"
                />
              )}
              <p className="text-sm leading-relaxed" style={{ color: blk(secCouple, 'header')?.color ?? secCouple.mutedColor ?? p.muted, fontFamily: blk(secCouple, 'header')?.fontFamily }}>
                {blk(secCouple, 'header')?.extraText?.trim() || secCouple.description?.trim() || 'Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri hari bahagia kami.'}
              </p>
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}

            <div className={`grid gap-12 items-center ${embedded ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
              {/* Groom */}
              <div
                style={{
                  ...blkStyle(secCouple, 'groom'),
                  ...blkSurf(secCouple, 'groom'),
                  ...(blkHidden(secCouple, 'groom') ? { display: 'none' } : {}),
                }}
                {...studioBlkProps('couple', 'groom', 'text-center space-y-4')}
              >
              <BlockAnimInner block={blk(secCouple, 'groom')} fallbackAnimation={customDesign.photoMotion} triggerOnView active={isCoverOpen} rootRef={observerRootRef} className="space-y-4">
                {adatRegion && secShowOrnaments(secCouple) && !blk(secCouple, 'groom')?.hideIcon && (
                  <AdatCardArchCap region={adatRegion} accentColor={blk(secCouple, 'groom')?.borderColor ?? p.accent} size="sm" className="-mb-2" />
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
                          borderColor: blk(secCouple, 'groom')?.borderColor ?? p.accent,
                          backgroundColor: adatStage?.portraitOuterStyle ? p.accent : p.surface,
                          ...(adatStage?.portraitOuterStyle ?? {}),
                        }}
                      >
                        <div
                          className={`w-full h-full overflow-hidden ${adatStage ? adatStage.portraitInnerClass : 'rounded-t-full'}`}
                          style={adatStage?.portraitInnerStyle}
                        >
                          <ResilientImage
                            src={blk(secCouple, 'groom')?.imageUrl?.trim() || invitation.groom.photoUrl}
                            alt={blk(secCouple, 'groom')?.text?.trim() || invitation.groom.fullName}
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
                      style={{ borderColor: blk(secCouple, 'groom')?.borderColor ?? p.border }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-t-full">
                        <ResilientImage
                          src={blk(secCouple, 'groom')?.imageUrl?.trim() || invitation.groom.photoUrl}
                          alt={blk(secCouple, 'groom')?.text?.trim() || invitation.groom.fullName}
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
                  <p className="text-xs tracking-wider uppercase" style={{ color: blk(secCouple, 'groom')?.color ?? p.accent }}>
                    {blk(secCouple, 'groom')?.extraText?.trim() || 'Mempelai Pria'}
                  </p>
                  <h4 className="font-display text-2xl sm:text-3xl font-medium" style={blkTypo(secCouple, 'groom')}>
                    {blk(secCouple, 'groom')?.text?.trim() || invitation.groom.fullName}
                  </h4>
                  <p className="text-xs leading-relaxed max-w-xs mx-auto" style={{ ...mutedStyle, ...(blk(secCouple, 'groom')?.color ? { color: blk(secCouple, 'groom')!.color } : {}), fontFamily: blk(secCouple, 'groom')?.fontFamily }}>
                    {blk(secCouple, 'groom')?.subtext?.trim() || invitation.groom.parentsLabel}
                  </p>
                  {!blk(secCouple, 'groom')?.hideIcon && (blk(secCouple, 'groom')?.extraText2?.trim() || invitation.groom.instagram) && (() => {
                    const groomIg = blk(secCouple, 'groom')?.extraText2?.trim() || invitation.groom.instagram;
                    return (
                    <a
                      href={`https://instagram.com/${groomIg.replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs pt-1 hover:opacity-75 transition-opacity"
                      style={{ color: blk(secCouple, 'groom')?.color ?? accentTextColor }}
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      {groomIg}
                    </a>
                    );
                  })()}
                </ScrollReveal>
              </BlockAnimInner>
              </div>

              {/* Bride */}
              <div
                style={{
                  ...blkStyle(secCouple, 'bride'),
                  ...blkSurf(secCouple, 'bride'),
                  ...(blkHidden(secCouple, 'bride') ? { display: 'none' } : {}),
                }}
                {...studioBlkProps('couple', 'bride', 'text-center space-y-4')}
              >
              <BlockAnimInner block={blk(secCouple, 'bride')} fallbackAnimation={customDesign.photoMotion} triggerOnView active={isCoverOpen} rootRef={observerRootRef} className="space-y-4">
                {adatRegion && secShowOrnaments(secCouple) && !blk(secCouple, 'bride')?.hideIcon && (
                  <AdatCardArchCap region={adatRegion} accentColor={blk(secCouple, 'bride')?.borderColor ?? p.accent} size="sm" className="-mb-2" />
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
                          borderColor: blk(secCouple, 'bride')?.borderColor ?? p.accent,
                          backgroundColor: adatStage?.portraitOuterStyle ? p.accent : p.surface,
                          ...(adatStage?.portraitOuterStyle ?? {}),
                        }}
                      >
                        <div
                          className={`w-full h-full overflow-hidden ${adatStage ? adatStage.portraitInnerClass : 'rounded-t-full'}`}
                          style={adatStage?.portraitInnerStyle}
                        >
                          <ResilientImage
                            src={blk(secCouple, 'bride')?.imageUrl?.trim() || invitation.bride.photoUrl}
                            alt={blk(secCouple, 'bride')?.text?.trim() || invitation.bride.fullName}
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
                      style={{ borderColor: blk(secCouple, 'bride')?.borderColor ?? p.border }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-t-full">
                        <ResilientImage
                          src={blk(secCouple, 'bride')?.imageUrl?.trim() || invitation.bride.photoUrl}
                          alt={blk(secCouple, 'bride')?.text?.trim() || invitation.bride.fullName}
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
                  <p className="text-xs tracking-wider uppercase" style={{ color: blk(secCouple, 'bride')?.color ?? p.accent }}>
                    {blk(secCouple, 'bride')?.extraText?.trim() || 'Mempelai Wanita'}
                  </p>
                  <h4 className="font-display text-2xl sm:text-3xl font-medium" style={blkTypo(secCouple, 'bride')}>
                    {blk(secCouple, 'bride')?.text?.trim() || invitation.bride.fullName}
                  </h4>
                  <p className="text-xs leading-relaxed max-w-xs mx-auto" style={{ ...mutedStyle, ...(blk(secCouple, 'bride')?.color ? { color: blk(secCouple, 'bride')!.color } : {}), fontFamily: blk(secCouple, 'bride')?.fontFamily }}>
                    {blk(secCouple, 'bride')?.subtext?.trim() || invitation.bride.parentsLabel}
                  </p>
                  {!blk(secCouple, 'bride')?.hideIcon && (blk(secCouple, 'bride')?.extraText2?.trim() || invitation.bride.instagram) && (() => {
                    const brideIg = blk(secCouple, 'bride')?.extraText2?.trim() || invitation.bride.instagram;
                    return (
                    <a
                      href={`https://instagram.com/${brideIg.replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs pt-1 hover:opacity-75 transition-opacity"
                      style={{ color: blk(secCouple, 'bride')?.color ?? accentTextColor }}
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      {brideIg}
                    </a>
                    );
                  })()}
                </ScrollReveal>
              </BlockAnimInner>
              </div>
            </div>
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="couple"
              textColor={secCouple.textColor ?? p.text}
              accentColor={secCouple.accentColor ?? p.accent}
              {...widgetOverlayProps}
              {...studioOverlayProps}
            />
          </section>
          )}

          {adatRegion && secShowOrnaments(secCouple) && (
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
          {!secCountdown.hidden && (feat.showCountdown || feat.showSaveCalendar) && (
          <section
            id="inv-sec-countdown"
            className="relative py-18 sm:py-24 text-center border-b overflow-hidden"
            style={secBgStyle('countdown')}
          >
            {renderSecBgImg('countdown')}
            <div className="relative z-10">
            {!blkHidden(secCountdown, 'header') && (
            <div style={{ ...blkStyle(secCountdown, 'header'), ...blkSurf(secCountdown, 'header') }} {...studioBlkProps('countdown', 'header')}>
            <BlockAnimInner block={blk(secCountdown, 'header')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="space-y-2 mb-9"
            >
              {adatRegion && secShowOrnaments(secCountdown) && (
                <AdatSectionHeaderBadge
                  region={adatRegion}
                  label={adatMeta?.ornamentAccentLabel}
                  accentColor={secCountdown.accentColor ?? p.accent}
                />
              )}
              <p
                className="text-xs tracking-[0.22em] uppercase"
                style={{ color: blk(secCountdown, 'header')?.color ?? secCountdown.accentColor ?? p.accent, fontFamily: blk(secCountdown, 'header')?.fontFamily }}
              >
                {blk(secCountdown, 'header')?.subtext?.trim() || secCountdown.eyebrow?.trim() || 'Menghitung Hari'}
              </p>
              <h3
                className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}
                style={blkTypo(secCountdown, 'header')}
              >
                {blk(secCountdown, 'header')?.text?.trim() || secCountdown.heading?.trim() || 'Menuju Hari Bahagia'}
              </h3>
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}

            {(blk(secCountdown, 'pavilion')?.imageUrl?.trim() || stationery.pavilionImg) && !blkHidden(secCountdown, 'pavilion') && (
              <div style={{ ...blkStyle(secCountdown, 'pavilion'), ...blkSurf(secCountdown, 'pavilion') }} {...studioBlkProps('countdown', 'pavilion', `${embedded ? 'w-44' : 'w-56'} mx-auto mb-7`)}>
                <BlockAnimInner block={blk(secCountdown, 'pavilion')} fallbackAnimation={customDesign.photoMotion} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                <img
                  src={blk(secCountdown, 'pavilion')?.imageUrl?.trim() || stationery.pavilionImg}
                  alt={stationery.pavilionAlt ?? 'Ilustrasi Adat'}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-contain mix-blend-multiply select-none"
                />
                </BlockAnimInner>
              </div>
            )}

            {feat.showCountdown && !blkHidden(secCountdown, 'timer') && (() => {
              const customLabels = (blk(secCountdown, 'timer')?.text ?? '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              const unitLabels = [
                customLabels[0] || 'Hari',
                customLabels[1] || 'Jam',
                customLabels[2] || 'Menit',
                customLabels[3] || 'Detik',
              ];
              return (
            <div style={blkStyle(secCountdown, 'timer')} {...studioBlkProps('countdown', 'timer')}>
            <BlockAnimInner block={blk(secCountdown, 'timer')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
            {countdown.isPast ? (
              <ScrollReveal variant="blur-focus" rootRef={observerRootRef} active={isCoverOpen}>
                <p className="text-sm mb-8" style={blk(secCountdown, 'timer')?.color ? { color: blk(secCountdown, 'timer')!.color } : mutedStyle}>
                  {blk(secCountdown, 'timer')?.subtext?.trim() || 'Acara pernikahan telah berlangsung. Terima kasih atas doa dan kehadirannya.'}
                </p>
              </ScrollReveal>
            ) : (
              <div className="grid grid-cols-4 gap-3 max-w-md mx-auto mb-9">
                {[
                  { label: unitLabels[0], val: countdown.days },
                  { label: unitLabels[1], val: countdown.hours },
                  { label: unitLabels[2], val: countdown.minutes },
                  { label: unitLabels[3], val: countdown.seconds },
                ].map((unit, idx) => {
                  const formatted = String(unit.val).padStart(2, '0');
                  const box = (
                    <div
                      className={`luxury-card py-4 pt-5 px-2 relative overflow-hidden shadow-md ${
                        adatStage ? adatStage.countdownRadiusClass : 'border-2 rounded-xl'
                      }`}
                      style={blkSurf(secCountdown, 'timer', p.surface, adatRegion ? `${p.accent}99` : p.border)}
                    >
                      {adatRegion && secShowOrnaments(secCountdown) && (
                        <AdatTumpalBand
                          region={adatRegion}
                          accentColor={p.accent}
                          height={8}
                          flip
                          className="absolute top-0 inset-x-0"
                        />
                      )}
                      <p className="font-mono-data text-2xl sm:text-3xl font-medium" style={blkTypo(secCountdown, 'timer')}>
                        {adatRegion ? <Adat3DFlipDigit value={formatted} /> : formatted}
                      </p>
                      <p className="text-xs mt-1" style={{ ...mutedStyle, ...(blk(secCountdown, 'timer')?.color ? { color: blk(secCountdown, 'timer')!.color } : {}), fontFamily: blk(secCountdown, 'timer')?.fontFamily }}>
                        {unit.label}
                      </p>
                    </div>
                  );

                  if (adatRegion) {
                    return (
                      <Adat3DScrollStage
                        key={`${unit.label}-${idx}`}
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
                      key={`${unit.label}-${idx}`}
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
            </BlockAnimInner>
            </div>
              );
            })()}

            {feat.showSaveCalendar && !blkHidden(secCountdown, 'actions') && (
            <div style={blkStyle(secCountdown, 'actions')} {...studioBlkProps('countdown', 'actions')}>
            <BlockAnimInner block={blk(secCountdown, 'actions')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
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
                className={`btn-luxury-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium transition-transform duration-300 hover:scale-[1.03] whitespace-nowrap ${
                  blk(secCountdown, 'actions')?.borderColor ? 'border' : ''
                }`}
                style={{
                  backgroundColor: blk(secCountdown, 'actions')?.bgColor ?? p.accent,
                  color: blk(secCountdown, 'actions')?.color ?? p.accentInk,
                  ...(blk(secCountdown, 'actions')?.borderColor ? { borderColor: blk(secCountdown, 'actions')!.borderColor } : {}),
                  ...(typeof blk(secCountdown, 'actions')?.borderRadius === 'number' ? { borderRadius: `${blk(secCountdown, 'actions')!.borderRadius}px` } : {}),
                  ...blkTypo(secCountdown, 'actions'),
                }}
              >
                {!blk(secCountdown, 'actions')?.hideIcon && <CalendarPlus className="w-4 h-4" />}
                {blk(secCountdown, 'actions')?.text?.trim() || feat.calendarButtonLabel}
              </a>
              <button
                type="button"
                onClick={() => downloadIcsCalendar(invitation)}
                className="luxury-card inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: blk(secCountdown, 'actions')?.borderColor ?? p.border,
                  color: p.text,
                  backgroundColor: p.surface,
                  ...(typeof blk(secCountdown, 'actions')?.borderRadius === 'number' ? { borderRadius: `${blk(secCountdown, 'actions')!.borderRadius}px` } : {}),
                }}
              >
                {!blk(secCountdown, 'actions')?.hideIcon && <Download className="w-4 h-4" />}
                {blk(secCountdown, 'actions')?.subtext?.trim() || feat.icsButtonLabel}
              </button>
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="countdown"
              textColor={secCountdown.textColor ?? p.text}
              accentColor={secCountdown.accentColor ?? p.accent}
              {...widgetOverlayProps}
              {...studioOverlayProps}
            />
          </section>
          )}

          {adatRegion && secShowOrnaments(secCountdown) && (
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
            <div style={{ ...blkStyle(secEvents, 'header'), ...blkSurf(secEvents, 'header') }} {...studioBlkProps('events', 'header')}>
            <BlockAnimInner block={blk(secEvents, 'header')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center space-y-2 mb-10"
            >
              <p
                className="text-xs tracking-[0.22em] uppercase"
                style={{ color: blk(secEvents, 'header')?.color ?? secEvents.accentColor ?? p.accent, fontFamily: blk(secEvents, 'header')?.fontFamily }}
              >
                {blk(secEvents, 'header')?.subtext?.trim() || secEvents.eyebrow?.trim() || (adatMeta ? adatMeta.ceremonyTitle : 'Rangkaian Acara')}
              </p>
              <h3
                className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}
                style={blkTypo(secEvents, 'header')}
              >
                {blk(secEvents, 'header')?.text?.trim() || secEvents.heading?.trim() || 'Waktu & Lokasi'}
              </h3>
              {(blk(secEvents, 'header')?.extraText?.trim() || secEvents.description?.trim()) && (
                <p className="text-xs max-w-md mx-auto leading-relaxed" style={{ color: secEvents.mutedColor ?? p.muted }}>
                  {blk(secEvents, 'header')?.extraText?.trim() || secEvents.description}
                </p>
              )}
              {adatRegion && secShowOrnaments(secEvents) && (
                <AdatSectionDivider
                  region={adatRegion}
                  accentColor={secEvents.accentColor ?? p.accent}
                  compact
                  className="pt-1"
                />
              )}
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}

            <div className={`grid gap-6 ${embedded ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
              {[invitation.akad, invitation.resepsi].map((eventItem, idx) => {
                const evKey = idx === 0 ? 'akad' : 'resepsi';
                if (blkHidden(secEvents, evKey)) return null;
                const evBlk = blk(secEvents, evKey);
                const showEvOrnaments = secShowOrnaments(secEvents) && !evBlk?.hideIcon;
                const cardInner = (
                  <div
                    style={blkStyle(secEvents, evKey)}
                    {...studioBlkProps('events', evKey, 'h-full')}
                  >
                  <BlockAnimInner block={evBlk} triggerOnView active={isCoverOpen} rootRef={observerRootRef} className="h-full">
                  <div
                    className={`luxury-card h-full p-6 pt-9 sm:p-8 sm:pt-10 text-center flex flex-col justify-between space-y-5 relative overflow-hidden shadow-lg ${
                      adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                    }`}
                    style={{
                      backgroundColor: evBlk?.bgColor ?? secEvents.cardBg ?? p.surface,
                      borderColor: evBlk?.borderColor ?? secEvents.cardBorderColor ?? (adatRegion ? p.accent : p.border),
                      ...(typeof evBlk?.borderRadius === 'number' ? { borderRadius: `${evBlk.borderRadius}px` } : {}),
                      ...(evBlk?.color ? { color: evBlk.color } : {}),
                      ...blkTypo(secEvents, evKey),
                      ...(adatRegion && showEvOrnaments ? (adatCardPattern ?? {}) : {}),
                    }}
                  >
                    {adatRegion && showEvOrnaments && (
                      <AdatCornerFrame
                        region={adatRegion}
                        accentColor={p.accent}
                        secondaryColor={p.border}
                        size="sm"
                      />
                    )}
                    <div className="relative z-10 space-y-3">
                      {adatRegion && showEvOrnaments && (
                        <AdatCardArchCap
                          region={adatRegion}
                          accentColor={p.accent}
                          size="sm"
                          className="mb-1"
                        />
                      )}
                      <h4 className="font-display text-2xl sm:text-3xl font-medium" style={blkTypo(secEvents, evKey)}>
                        {evBlk?.text?.trim() || eventItem.label}
                      </h4>
                      {showEvOrnaments && (
                        adatRegion ? (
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
                        )
                      )}
                      <p className="text-sm font-medium">{formatIndonesianDate(eventItem.date)}</p>
                      <p className="text-xs font-mono-data" style={evBlk?.color ? { color: evBlk.color } : mutedStyle}>
                        {evBlk?.extraText?.trim() || `Pukul ${eventItem.startTime} – ${eventItem.endTime} WIB`}
                      </p>
                      <div className="pt-2 space-y-1">
                        <p className="text-sm font-medium">{evBlk?.subtext?.trim() || eventItem.venue}</p>
                        <p className="text-xs leading-relaxed" style={evBlk?.color ? { color: evBlk.color } : mutedStyle}>
                          {evBlk?.extraText2?.trim() || eventItem.address}
                        </p>
                      </div>
                    </div>
                    {feat.showMapsButton && (
                      <div className="pt-2">
                        <a
                          href={eventItem.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium border w-full transition-colors duration-300 hover:opacity-80 whitespace-nowrap"
                          style={{ borderColor: evBlk?.borderColor ?? p.border, color: evBlk?.color ?? p.text }}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          {evBlk?.buttonText?.trim() || feat.mapsButtonLabel}
                        </a>
                      </div>
                    )}
                  </div>
                  </BlockAnimInner>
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

            {/* Live Stream & QR Check-in controlled by Canva Studio Features */}
            {!blkHidden(secEvents, 'qr') &&
              (feat.showQrCheckin || (feat.showLiveStream && invitation.liveStreamUrl.trim())) &&
              (() => {
              const qrBlk = blk(secEvents, 'qr');
              const showQrOrnaments = secShowOrnaments(secEvents) && !qrBlk?.hideIcon;
              const qrCard = (
                <div id="inv-sec-qr" style={blkStyle(secEvents, 'qr')} {...studioBlkProps('events', 'qr')}>
                <BlockAnimInner block={qrBlk} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                <div
                  className={`mt-6 p-6 pt-8 sm:p-7 sm:pt-9 flex flex-col gap-6 items-center justify-between relative overflow-hidden shadow-md ${
                    adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                  } ${
                    embedded ? 'text-center' : 'sm:flex-row sm:text-left'
                  }`}
                  style={{
                    backgroundColor: qrBlk?.bgColor ?? secEvents.cardBg ?? p.surfaceAlt,
                    borderColor: qrBlk?.borderColor ?? secEvents.cardBorderColor ?? (adatRegion ? `${p.accent}99` : p.border),
                    ...(typeof qrBlk?.borderRadius === 'number' ? { borderRadius: `${qrBlk.borderRadius}px` } : {}),
                    ...blkTypo(secEvents, 'qr'),
                    ...(adatRegion && showQrOrnaments ? (adatCardPattern ?? {}) : {}),
                  }}
                >
                  {adatRegion && showQrOrnaments && (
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
                      style={{ color: qrBlk?.color ?? accentTextColor }}
                    >
                      <QrCode className="w-4 h-4" />
                      {qrBlk?.text?.trim() || (feat.showQrCheckin ? `${feat.qrCheckinLabel} — ${displayGuest}` : feat.liveStreamLabel)}
                    </div>
                    <p className="text-xs leading-relaxed" style={qrBlk?.color ? { color: qrBlk.color } : mutedStyle}>
                      {qrBlk?.subtext?.trim() || feat.qrCheckinNote}
                    </p>
                    {feat.showLiveStream && invitation.liveStreamUrl.trim() && (
                      <div className="pt-1">
                        <a
                          href={invitation.liveStreamUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4 hover:opacity-75"
                          style={{ color: accentTextColor }}
                        >
                          <Video className="w-3.5 h-3.5" />
                          {qrBlk?.buttonText?.trim() || feat.liveStreamLabel}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  {feat.showQrCheckin && (
                  <div
                    className="flex flex-col items-center gap-2 shrink-0"
                    style={{
                      transform: adatRegion ? 'translateZ(22px)' : undefined,
                    }}
                  >
                    <div
                      className="p-2.5 bg-white rounded-xl border transition-transform duration-500 hover:scale-105 shadow-md"
                      style={{ borderColor: p.border }}
                      aria-label="Kode QR Check-in tamu"
                    >
                      <QrCodeImage
                        value={qrPayload}
                        size={112}
                        darkColor="#0F1B3D"
                        lightColor="#FFFFFF"
                        alt={`Kode QR Check-in ${displayGuest}`}
                      />
                    </div>
                    {!embedded && (
                      <button
                        type="button"
                        disabled={downloadingTicket}
                        onClick={() => {
                          setDownloadingTicket(true);
                          const primaryEvt = invitation.resepsi?.date ? invitation.resepsi : invitation.akad;
                          void downloadQrTicketPng({
                            payload: qrPayload,
                            guestName: displayGuest,
                            coupleTitle: `${invitation.groom.nickname} & ${invitation.bride.nickname}`,
                            eventDate: primaryEvt?.date ? formatIndonesianDate(primaryEvt.date) : undefined,
                            venueName: primaryEvt?.venue || undefined,
                            slug: invitation.slug,
                          }).finally(() => setDownloadingTicket(false));
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium underline underline-offset-4 hover:opacity-75 cursor-pointer disabled:opacity-50"
                        style={{ color: accentTextColor }}
                      >
                        <Download className="w-3 h-3" />
                        <span>{downloadingTicket ? 'Menyiapkan...' : 'Simpan E-Ticket'}</span>
                      </button>
                    )}
                  </div>
                  )}
                </div>
                </BlockAnimInner>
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

            {/* Pre-wedding Video Card controlled by Canva Studio Features */}
            {feat.showPreweddingVideo && feat.preweddingVideoUrl.trim() && (() => {
              const embedUrl = getVideoEmbedUrl(feat.preweddingVideoUrl);
              return (
                <div
                  className="mt-6 rounded-2xl border p-4 sm:p-5 space-y-3 shadow-md"
                  style={{
                    backgroundColor: secEvents.cardBg ?? p.surface,
                    borderColor: secEvents.cardBorderColor ?? p.border,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className="inline-flex items-center gap-2 text-xs font-semibold"
                      style={{ color: accentTextColor }}
                    >
                      <Video className="w-4 h-4" />
                      {feat.preweddingVideoLabel}
                    </p>
                    <a
                      href={feat.preweddingVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] underline underline-offset-4 hover:opacity-75"
                      style={{ color: accentTextColor }}
                    >
                      Buka Link <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  {embedUrl ? (
                    <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black/90">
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
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border"
                      style={{ borderColor: p.border, color: p.text }}
                    >
                      <Play className="w-3.5 h-3.5" />
                      Tonton {feat.preweddingVideoLabel}
                    </a>
                  )}
                </div>
              );
            })()}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="events"
              textColor={secEvents.textColor ?? p.text}
              accentColor={secEvents.accentColor ?? p.accent}
              {...widgetOverlayProps}
              {...studioOverlayProps}
            />
          </section>
          )}

          {adatRegion && secShowOrnaments(secEvents) && (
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
            <div style={{ ...blkStyle(secGallery, 'header'), ...blkSurf(secGallery, 'header') }} {...studioBlkProps('gallery', 'header')}>
            <BlockAnimInner block={blk(secGallery, 'header')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center space-y-2 mb-10"
            >
              {adatRegion && secShowOrnaments(secGallery) && (
                <AdatSectionHeaderBadge
                  region={adatRegion}
                  label={theme.regionLabel ? `Kisah Adat ${theme.regionLabel}` : undefined}
                  accentColor={secGallery.accentColor ?? p.accent}
                />
              )}
              <p
                className="text-xs tracking-[0.22em] uppercase"
                style={{ color: blk(secGallery, 'header')?.color ?? secGallery.accentColor ?? p.accent, fontFamily: blk(secGallery, 'header')?.fontFamily }}
              >
                {blk(secGallery, 'header')?.subtext?.trim() || secGallery.eyebrow?.trim() || 'Kisah & Momen'}
              </p>
              <h3
                className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}
                style={blkTypo(secGallery, 'header')}
              >
                {blk(secGallery, 'header')?.text?.trim() || secGallery.heading?.trim() || feat.loveStoryHeading}
              </h3>
              {(blk(secGallery, 'header')?.extraText?.trim() || secGallery.description?.trim()) && (
                <p className="text-xs max-w-md mx-auto leading-relaxed" style={{ color: secGallery.mutedColor ?? p.muted }}>
                  {blk(secGallery, 'header')?.extraText?.trim() || secGallery.description}
                </p>
              )}
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}

            {feat.showLoveStory && !blkHidden(secGallery, 'story') && invitation.loveStory.length > 0 && (() => {
              const storyBlk = blk(secGallery, 'story');
              return (
              <div
                id="inv-sec-story"
                style={{
                  ...blkStyle(secGallery, 'story'),
                  ...blkSurf(secGallery, 'story'),
                  ...(storyBlk?.bgColor ? { padding: '16px' } : {}),
                }}
                {...studioBlkProps('gallery', 'story', 'max-w-lg mx-auto mb-12 space-y-8 relative')}
              >
              <BlockAnimInner block={storyBlk} triggerOnView active={isCoverOpen} rootRef={observerRootRef} className="space-y-8">
                {invitation.loveStory.map((story, idx) => {
                  const row = (
                    <div className="grid grid-cols-[64px_1fr] gap-4 items-start">
                      <p
                        className="font-mono-data text-sm font-medium pt-0.5"
                        style={{ color: storyBlk?.color ?? p.accent }}
                      >
                        {idx === 0 && storyBlk?.extraText?.trim() ? storyBlk.extraText : story.year}
                      </p>
                      <div className="pb-6 border-b space-y-1.5" style={{ borderColor: storyBlk?.borderColor ?? p.border }}>
                        <h4 className="font-display text-xl font-medium" style={blkTypo(secGallery, 'story')}>
                          {idx === 0 && storyBlk?.text?.trim() ? storyBlk.text : story.title}
                        </h4>
                        <p className="text-xs sm:text-sm leading-relaxed" style={{ ...(storyBlk?.color ? { color: storyBlk.color } : mutedStyle), fontFamily: storyBlk?.fontFamily }}>
                          {idx === 0 && storyBlk?.subtext?.trim() ? storyBlk.subtext : story.story}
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
              </BlockAnimInner>
              </div>
              );
            })()}

            {feat.showGallery && !blkHidden(secGallery, 'grid') && (() => {
              const gridBlk = blk(secGallery, 'grid');
              const rawPhotos = gridBlk?.images !== undefined ? gridBlk.images : invitation.galleryPhotos;
              const photos = rawPhotos.slice(0, feat.galleryLimit);
              if (photos.length === 0) return null;
              return (
              <div style={blkStyle(secGallery, 'grid')} {...studioBlkProps('gallery', 'grid')}>
              <BlockAnimInner block={gridBlk} fallbackAnimation={customDesign.photoMotion} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
              <div className={`grid gap-3.5 ${embedded ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {photos.map((photo, index) => {
                  const tile = (
                    <button
                      type="button"
                      onClick={() => {
                        if (!studioInteractive) setLightboxUrl(photo);
                      }}
                      className={`group luxury-card relative block w-full aspect-[3/4] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 shadow-md ${
                        adatStage ? adatStage.galleryFrameClass : 'rounded-xl border'
                      }`}
                      style={{
                        borderColor: gridBlk?.borderColor ?? (adatRegion ? `${p.accent}80` : p.border),
                        backgroundColor: gridBlk?.bgColor ?? (adatRegion ? p.surface : undefined),
                        ...(typeof gridBlk?.borderRadius === 'number' ? { borderRadius: `${gridBlk.borderRadius}px` } : {}),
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
              </BlockAnimInner>
              </div>
              );
            })()}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="gallery"
              textColor={secGallery.textColor ?? p.text}
              accentColor={secGallery.accentColor ?? p.accent}
              {...widgetOverlayProps}
              {...studioOverlayProps}
            />
          </section>
          )}

          {adatRegion && secShowOrnaments(secGallery) && (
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
            <div style={{ ...blkStyle(secGift, 'header'), ...blkSurf(secGift, 'header') }} {...studioBlkProps('gift', 'header')}>
            <BlockAnimInner block={blk(secGift, 'header')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center max-w-md mx-auto space-y-2 mb-10"
            >
              <p
                className="text-xs tracking-[0.22em] uppercase"
                style={{ color: blk(secGift, 'header')?.color ?? secGift.accentColor ?? p.accent, fontFamily: blk(secGift, 'header')?.fontFamily }}
              >
                {blk(secGift, 'header')?.extraText?.trim() || secGift.eyebrow?.trim() || (adatMeta ? adatMeta.giftLabel : 'Tanda Kasih')}
              </p>
              <h3
                className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}
                style={blkTypo(secGift, 'header')}
              >
                {blk(secGift, 'header')?.text?.trim() || secGift.heading?.trim() || feat.envelopeHeading}
              </h3>
              {adatRegion && secShowOrnaments(secGift) && (
                <AdatSectionDivider
                  region={adatRegion}
                  accentColor={secGift.accentColor ?? p.accent}
                  compact
                  className="py-1"
                />
              )}
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: blk(secGift, 'header')?.color ?? secGift.mutedColor ?? p.muted, fontFamily: blk(secGift, 'header')?.fontFamily }}>
                {blk(secGift, 'header')?.subtext?.trim() || secGift.description?.trim() || 'Doa restu Anda adalah karunia terbesar bagi kami. Apabila berkenan memberikan tanda kasih, dapat melalui tautan di bawah ini.'}
              </p>
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}

            <div className="grid gap-4 max-w-xl mx-auto">
              {feat.showDigitalEnvelope && !blkHidden(secGift, 'banks') && (
              <div style={blkStyle(secGift, 'banks')} {...studioBlkProps('gift', 'banks')}>
              <BlockAnimInner block={blk(secGift, 'banks')} triggerOnView active={isCoverOpen} rootRef={observerRootRef} className="grid gap-4">
              {invitation.bankAccounts.map((bank, idx) => {
                const isCopied = copiedId === bank.id;
                const banksBlk = blk(secGift, 'banks');
                const showGiftOrn = secShowOrnaments(secGift);
                const bankDisplayName = idx === 0 && banksBlk?.subtext?.trim() ? banksBlk.subtext : bank.bankName;
                const accountNumberDisplay = idx === 0 && banksBlk?.extraText?.trim() ? banksBlk.extraText : bank.accountNumber;
                const accountHolderDisplay = idx === 0 && banksBlk?.extraText2?.trim() ? banksBlk.extraText2 : bank.accountHolder;
                const bankCard = (
                  <div
                    className={`luxury-card p-5 pt-7 sm:p-6 sm:pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden shadow-md ${
                      adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                    }`}
                    style={{
                      backgroundColor: banksBlk?.bgColor ?? secGift.cardBg ?? p.surface,
                      borderColor: banksBlk?.borderColor ?? secGift.cardBorderColor ?? (adatRegion ? `${p.accent}99` : p.border),
                      ...(typeof banksBlk?.borderRadius === 'number' ? { borderRadius: `${banksBlk.borderRadius}px` } : {}),
                      ...blkTypo(secGift, 'banks'),
                      ...(adatRegion && showGiftOrn ? (adatCardPattern ?? {}) : {}),
                    }}
                  >
                    {adatRegion && showGiftOrn && (
                      <AdatCornerFrame
                        region={adatRegion}
                        accentColor={p.accent}
                        secondaryColor={p.border}
                        size="sm"
                      />
                    )}
                    <div className="relative z-10 space-y-1">
                      <p className="text-xs font-medium" style={banksBlk?.color ? { color: banksBlk.color } : mutedStyle}>
                        Transfer Bank · {bankDisplayName}
                      </p>
                      <p className="font-mono-data text-lg sm:text-xl font-medium tracking-tight">
                        {accountNumberDisplay}
                      </p>
                      <p className="text-xs" style={banksBlk?.color ? { color: banksBlk.color } : mutedStyle}>
                        a.n. {accountHolderDisplay}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(bank.id, accountNumberDisplay)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: isCopied ? p.accent : 'transparent',
                        color: isCopied ? p.accentInk : (banksBlk?.color ?? p.text),
                        borderColor: isCopied ? p.accent : (banksBlk?.borderColor ?? p.border),
                      }}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {isCopied ? 'Tersalin' : (banksBlk?.text?.trim() || feat.envelopeCopyLabel)}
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
              </BlockAnimInner>
              </div>
              )}

              {feat.showGiftRegistry && !blkHidden(secGift, 'address') && invitation.giftAddress.address && (() => {
                const addrBlk = blk(secGift, 'address');
                const showGiftOrn = secShowOrnaments(secGift);
                const recipientDisplay = addrBlk?.extraText?.trim() || `${invitation.giftAddress.recipient} · ${invitation.giftAddress.phone}`;
                const addressDisplay = addrBlk?.subtext?.trim() || invitation.giftAddress.address;
                const giftCard = (
                  <div style={blkStyle(secGift, 'address')} {...studioBlkProps('gift', 'address')}>
                  <BlockAnimInner block={addrBlk} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                  <div
                    className={`luxury-card p-5 pt-7 sm:p-6 sm:pt-8 space-y-3 relative overflow-hidden shadow-md ${
                      adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                    }`}
                    style={{
                      backgroundColor: addrBlk?.bgColor ?? secGift.cardBg ?? p.surfaceAlt,
                      borderColor: addrBlk?.borderColor ?? secGift.cardBorderColor ?? (adatRegion ? `${p.accent}99` : p.border),
                      ...(typeof addrBlk?.borderRadius === 'number' ? { borderRadius: `${addrBlk.borderRadius}px` } : {}),
                      ...blkTypo(secGift, 'address'),
                      ...(adatRegion && showGiftOrn ? (adatCardPattern ?? {}) : {}),
                    }}
                  >
                    {adatRegion && showGiftOrn && (
                      <AdatCornerFrame
                        region={adatRegion}
                        accentColor={p.accent}
                        secondaryColor={p.border}
                        size="sm"
                      />
                    )}
                    <div className="relative z-10 flex items-start gap-3">
                      {!addrBlk?.hideIcon && (
                        <Gift className="w-4 h-4 mt-0.5 shrink-0" style={{ color: addrBlk?.color ?? p.accent }} />
                      )}
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{addrBlk?.text?.trim() || feat.giftRegistryHeading}</p>
                        <p className="text-xs" style={addrBlk?.color ? { color: addrBlk.color } : mutedStyle}>
                          {recipientDisplay}
                        </p>
                        <p className="text-xs leading-relaxed" style={addrBlk?.color ? { color: addrBlk.color } : mutedStyle}>
                          {addressDisplay}
                        </p>
                        {feat.giftRegistryNote && (
                          <p className="text-[11px] italic pt-0.5" style={{ color: p.accent }}>
                            {feat.giftRegistryNote}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          'gift-address',
                          `${recipientDisplay} - ${addressDisplay}`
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
                      {copiedId === 'gift-address' ? 'Alamat Tersalin' : (addrBlk?.buttonText?.trim() || feat.giftCopyLabel)}
                    </button>
                  </div>
                  </BlockAnimInner>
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
              {...widgetOverlayProps}
              {...studioOverlayProps}
            />
          </section>
          )}

          {adatRegion && secShowOrnaments(secGift) && (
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
          {feat.showRsvp && !secRsvp.hidden && (
          <section
            id="inv-sec-rsvp"
            className="relative py-18 sm:py-24 overflow-hidden"
            style={secBgStyle('rsvp')}
          >
            {renderSecBgImg('rsvp')}
            <div className="relative z-10">
            {!blkHidden(secRsvp, 'header') && (
            <div style={{ ...blkStyle(secRsvp, 'header'), ...blkSurf(secRsvp, 'header') }} {...studioBlkProps('rsvp', 'header')}>
            <BlockAnimInner block={blk(secRsvp, 'header')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
            <ScrollReveal
              variant="blur-focus"
              rootRef={observerRootRef}
              active={isCoverOpen}
              className="text-center space-y-2 mb-10"
            >
              {adatRegion && secShowOrnaments(secRsvp) && (
                <AdatSectionHeaderBadge
                  region={adatRegion}
                  label={theme.regionLabel ? `Buku Tamu · ${theme.regionLabel}` : undefined}
                  accentColor={secRsvp.accentColor ?? p.accent}
                />
              )}
              <p
                className="text-xs tracking-[0.22em] uppercase"
                style={{ color: blk(secRsvp, 'header')?.color ?? secRsvp.accentColor ?? p.accent, fontFamily: blk(secRsvp, 'header')?.fontFamily }}
              >
                {blk(secRsvp, 'header')?.subtext?.trim() || secRsvp.eyebrow?.trim() || feat.rsvpSubtitle}
              </p>
              <h3
                className={`font-display ${adatStage ? adatStage.headingClass : ''} ${embedded ? 'text-3xl' : 'text-4xl'}`}
                style={blkTypo(secRsvp, 'header')}
              >
                {blk(secRsvp, 'header')?.text?.trim() || secRsvp.heading?.trim() || feat.rsvpHeading}
              </h3>
              <p className="text-xs font-mono-data" style={{ color: secRsvp.mutedColor ?? p.muted }}>
                {blk(secRsvp, 'header')?.extraText?.trim() || `${invitationRsvps.length} ucapan · ${attendingCount} tamu konfirmasi hadir`}
              </p>
            </ScrollReveal>
            </BlockAnimInner>
            </div>
            )}

            {!blkHidden(secRsvp, 'form') && (() => {
              const rsvpBlk = blk(secRsvp, 'form');
              const showRsvpOrn = secShowOrnaments(secRsvp);
              const rsvpBg = rsvpBlk?.bgColor ?? secRsvp.cardBg ?? (stationery.rsvpIvoryCard ? stationery.rsvpCardBg ?? '#F9F5EC' : p.surface);
              const rsvpText = rsvpBlk?.color ?? secRsvp.textColor ?? (stationery.rsvpIvoryCard ? stationery.rsvpCardTextColor ?? '#16243B' : p.text);
              const rsvpMuted = secRsvp.mutedColor ?? (stationery.rsvpIvoryCard ? stationery.rsvpCardMutedColor ?? '#56647B' : p.muted);
              const rsvpBorder = rsvpBlk?.borderColor ?? secRsvp.cardBorderColor ?? (stationery.rsvpIvoryCard ? stationery.rsvpCardBorderColor ?? '#D4AF6A' : (adatRegion ? p.accent : p.border));
              const rsvpLabelStyle = { color: rsvpMuted };
              const statusParts = (rsvpBlk?.extraText ?? '').split('|').map((s) => s.trim());
              const nameLabel = rsvpBlk?.subtext?.trim() || 'Nama Lengkap';
              const statusLabel = statusParts[0] || 'Kehadiran';
              const countLabel = statusParts[1] || 'Jumlah Tamu';
              const msgLabel = rsvpBlk?.extraText2?.trim() || 'Ucapan & Doa';

              const rsvpForm = (
                <div style={blkStyle(secRsvp, 'form')} {...studioBlkProps('rsvp', 'form')}>
                <BlockAnimInner block={rsvpBlk} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                <form
                  onSubmit={handleRsvpSubmit}
                  className={`max-w-lg mx-auto p-6 pt-9 sm:p-8 sm:pt-10 space-y-4 mb-10 relative overflow-hidden shadow-lg ${
                    adatStage ? `${adatStage.cardRadiusClass} ${adatStage.cardBorderClass}` : 'rounded-2xl border-2'
                  }`}
                  style={{
                    backgroundColor: rsvpBg,
                    color: rsvpText,
                    borderColor: rsvpBorder,
                    ...(typeof rsvpBlk?.borderRadius === 'number' ? { borderRadius: `${rsvpBlk.borderRadius}px` } : {}),
                    ...blkTypo(secRsvp, 'form'),
                    ...(stationery.rsvpIvoryCard || !showRsvpOrn ? {} : (adatCardPattern ?? {})),
                  }}
                >
                  {adatRegion && showRsvpOrn && (
                    <AdatCornerFrame
                      region={adatRegion}
                      accentColor={p.accent}
                      secondaryColor={p.border}
                      size="sm"
                    />
                  )}
                  <div className="relative z-10 space-y-1.5">
                    <label className="block text-xs font-medium" style={rsvpLabelStyle}>
                      {nameLabel}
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
                        {statusLabel}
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
                        {countLabel}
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
                      {msgLabel}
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

                  {feat.allowWishStickers && feat.wishStickers.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium" style={rsvpLabelStyle}>
                        Stiker Ucapan (opsional)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {feat.wishStickers.map((stk) => {
                          const selected = rsvpSticker === stk;
                          return (
                            <button
                              key={stk}
                              type="button"
                              onClick={() => setRsvpSticker(selected ? '' : stk)}
                              className={`px-2.5 py-1 rounded-lg border text-base transition-transform cursor-pointer ${
                                selected ? 'scale-110 shadow-sm' : 'opacity-80 hover:opacity-100'
                              }`}
                              style={{
                                borderColor: selected ? p.accent : rsvpBorder,
                                backgroundColor: selected ? `${p.accent}22` : 'transparent',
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
                    {rsvpBlk?.text?.trim() || feat.rsvpButtonLabel}
                  </button>
                </form>
                </BlockAnimInner>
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
            {!blkHidden(secRsvp, 'wishes') && (() => {
              const wishesBlk = blk(secRsvp, 'wishes');
              return (
            <div
              style={{
                borderColor: wishesBlk?.borderColor ?? p.border,
                ...blkSurf(secRsvp, 'wishes'),
                ...(wishesBlk?.bgColor ? { padding: '12px 16px' } : {}),
                ...blkStyle(secRsvp, 'wishes'),
              }}
              {...studioBlkProps('rsvp', 'wishes', 'max-w-lg mx-auto divide-y')}
            >
            <BlockAnimInner block={wishesBlk} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
              {invitationRsvps.length === 0 ? (
                <ScrollReveal variant="blur-focus" rootRef={observerRootRef} active={isCoverOpen}>
                  <p className="text-center text-xs py-6" style={mutedStyle}>
                    {wishesBlk?.subtext?.trim() || 'Belum ada ucapan. Jadilah yang pertama memberikan doa terbaik.'}
                  </p>
                </ScrollReveal>
              ) : (
                invitationRsvps.map((item, idx) => {
                  const combinedReplies = [...(item.replies ?? []), ...(localReplies[item.id] ?? [])];
                  const isReplying = replyingToId === item.id;
                  const wishArticle = (
                    <article className="py-5 space-y-2" style={{ borderColor: wishesBlk?.borderColor ?? p.border }}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium flex items-center gap-1.5" style={blkTypo(secRsvp, 'wishes')}>
                          {item.sticker && <span className="text-base leading-none">{item.sticker}</span>}
                          <span>{item.guestName}</span>
                        </p>
                        <span className="text-xs" style={wishesBlk?.color ? { color: wishesBlk.color } : mutedStyle}>
                          {item.status}
                          {item.status === 'Hadir' ? ` · ${item.guestCount} tamu` : ''}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm leading-relaxed" style={wishesBlk?.color ? { color: wishesBlk.color } : mutedStyle}>
                        {item.message}
                      </p>

                      {combinedReplies.length > 0 && (
                        <div
                          className="mt-2 ml-3 pl-3 border-l-2 space-y-2"
                          style={{ borderColor: `${p.accent}66` }}
                        >
                          {combinedReplies.map((rep) => (
                            <div key={rep.id} className="space-y-0.5">
                              <p className="text-[11px] font-semibold flex items-center gap-1" style={{ color: accentTextColor }}>
                                {rep.sticker && <span>{rep.sticker}</span>}
                                {rep.authorName}
                              </p>
                              <p className="text-xs leading-relaxed" style={mutedStyle}>
                                {rep.message}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {feat.allowWishReply && (
                        <div className="pt-1">
                          {!isReplying ? (
                            <button
                              type="button"
                              onClick={() => setReplyingToId(item.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline cursor-pointer"
                              style={{ color: accentTextColor }}
                            >
                              <MessageSquare className="w-3 h-3" />
                              {feat.replyButtonLabel}
                            </button>
                          ) : (
                            <form
                              onSubmit={(e) => handleReplySubmit(item.id, e)}
                              className="mt-2 p-2.5 rounded-xl border space-y-2"
                              style={{ borderColor: p.border, backgroundColor: p.surface }}
                            >
                              <input
                                type="text"
                                value={replyAuthor}
                                onChange={(e) => setReplyAuthor(e.target.value)}
                                placeholder="Nama Anda"
                                className="w-full px-2.5 py-1.5 rounded-lg border text-xs bg-transparent"
                                style={{ borderColor: p.border, color: p.text }}
                              />
                              <input
                                type="text"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Tulis balasan ucapan..."
                                className="w-full px-2.5 py-1.5 rounded-lg border text-xs bg-transparent"
                                style={{ borderColor: p.border, color: p.text }}
                              />
                              {feat.allowWishStickers && feat.wishStickers.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {feat.wishStickers.slice(0, 6).map((stk) => (
                                    <button
                                      key={stk}
                                      type="button"
                                      onClick={() => setReplySticker(replySticker === stk ? '' : stk)}
                                      className={`px-1.5 py-0.5 rounded border text-sm cursor-pointer ${
                                        replySticker === stk ? 'scale-110' : 'opacity-75'
                                      }`}
                                      style={{ borderColor: replySticker === stk ? p.accent : p.border }}
                                    >
                                      {stk}
                                    </button>
                                  ))}
                                </div>
                              )}
                              <div className="flex items-center gap-2">
                                <button
                                  type="submit"
                                  className="px-3 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                                  style={{ backgroundColor: p.accent, color: p.accentInk }}
                                >
                                  Kirim Balasan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReplyingToId(null)}
                                  className="px-2 py-1 text-[11px] cursor-pointer"
                                  style={mutedStyle}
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
            </BlockAnimInner>
            </div>
              );
            })()}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="rsvp"
              textColor={secRsvp.textColor ?? p.text}
              accentColor={secRsvp.accentColor ?? p.accent}
              {...widgetOverlayProps}
              {...studioOverlayProps}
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
            <div style={{ ...blkStyle(secFooter, 'monogram'), ...blkSurf(secFooter, 'monogram') }} {...studioBlkProps('footer', 'monogram', 'space-y-4')}>
            <BlockAnimInner block={blk(secFooter, 'monogram')} triggerOnView active={isCoverOpen} rootRef={observerRootRef} className="space-y-4">
            {secShowOrnaments(secFooter) && !blk(secFooter, 'monogram')?.hideIcon ? (
              adatRegion ? (
                <div className="flex flex-col items-center justify-center">
                  <AdatSectionHeaderBadge
                    region={adatRegion}
                    label={blk(secFooter, 'monogram')?.subtext?.trim() || adatMeta?.closing}
                    accentColor={blk(secFooter, 'monogram')?.color ?? p.accent}
                    showMandala
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <OrnamentalDivider
                    accentColor={blk(secFooter, 'monogram')?.color ?? p.accent}
                    rootRef={observerRootRef}
                    active={isCoverOpen}
                  />
                  {blk(secFooter, 'monogram')?.subtext?.trim() && (
                    <p
                      className="text-xs uppercase tracking-[0.22em]"
                      style={{ color: blk(secFooter, 'monogram')?.color ?? p.accent, fontFamily: blk(secFooter, 'monogram')?.fontFamily }}
                    >
                      {blk(secFooter, 'monogram')!.subtext}
                    </p>
                  )}
                </div>
              )
            ) : (
              blk(secFooter, 'monogram')?.subtext?.trim() && (
                <p
                  className="text-xs uppercase tracking-[0.22em]"
                  style={{ color: blk(secFooter, 'monogram')?.color ?? p.accent, fontFamily: blk(secFooter, 'monogram')?.fontFamily }}
                >
                  {blk(secFooter, 'monogram')!.subtext}
                </p>
              )
            )}

            {secShowOrnaments(secFooter) && !blk(secFooter, 'monogram')?.hideIcon && (
              <ScrollReveal
                variant="zoom-soft"
                duration={820}
                withBlur
                rootRef={observerRootRef}
                active={isCoverOpen}
              >
                <Heart className="w-4 h-4 mx-auto opacity-80" style={{ color: blk(secFooter, 'monogram')?.color ?? p.accent }} />
              </ScrollReveal>
            )}
            <p className={`font-display text-3xl sm:text-4xl ${adatStage ? adatStage.headingClass : ''}`} style={blkTypo(secFooter, 'monogram')}>
              {blk(secFooter, 'monogram')?.text?.trim() || secFooter.heading?.trim() || `${invitation.groom.nickname} & ${invitation.bride.nickname}`}
            </p>
            </BlockAnimInner>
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
                  <div style={blkStyle(secFooter, 'note')} {...studioBlkProps('footer', 'note')}>
                  <BlockAnimInner block={blk(secFooter, 'note')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                  <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: blk(secFooter, 'note')?.color ?? secFooter.mutedColor ?? p.muted, ...blkSurf(secFooter, 'note') }}>
                    {blk(secFooter, 'note')?.text?.trim() || customDesign.footerClosingNote?.trim() || secFooter.description?.trim() || 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.'}
                  </p>
                  </BlockAnimInner>
                  </div>
                  )}
                  {(blk(secFooter, 'brand')?.subtext?.trim() || (secShowOrnaments(secFooter) && adatMeta)) && (
                    <p
                      className="text-[10px] font-mono-data uppercase tracking-[0.22em] pt-2"
                      style={{ color: blk(secFooter, 'brand')?.color ?? secFooter.accentColor ?? p.accent }}
                    >
                      {blk(secFooter, 'brand')?.subtext?.trim() || `Motif: ${adatMeta?.motifName}`}
                    </p>
                  )}
                  {!blkHidden(secFooter, 'brand') && (
                  <div style={blkStyle(secFooter, 'brand')} {...studioBlkProps('footer', 'brand')}>
                  <BlockAnimInner block={blk(secFooter, 'brand')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                  <p className="text-[11px] pt-4 opacity-60" style={{ color: blk(secFooter, 'brand')?.color ?? secFooter.mutedColor ?? p.muted, ...blkSurf(secFooter, 'brand') }}>
                    {blk(secFooter, 'brand')?.text?.trim() || customDesign.footerBrandText?.trim() || 'Undangan digital oleh YouthCreative'}
                  </p>
                  </BlockAnimInner>
                  </div>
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
                <div style={blkStyle(secFooter, 'note')} {...studioBlkProps('footer', 'note')}>
                <BlockAnimInner block={blk(secFooter, 'note')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: blk(secFooter, 'note')?.color ?? secFooter.mutedColor ?? p.muted, ...blkSurf(secFooter, 'note') }}>
                  {blk(secFooter, 'note')?.text?.trim() || customDesign.footerClosingNote?.trim() || secFooter.description?.trim() || 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.'}
                </p>
                </BlockAnimInner>
                </div>
                )}
                {(blk(secFooter, 'brand')?.subtext?.trim() || (secShowOrnaments(secFooter) && adatMeta)) && (
                  <p
                    className="text-[10px] font-mono-data uppercase tracking-[0.22em] pt-2"
                    style={{ color: blk(secFooter, 'brand')?.color ?? secFooter.accentColor ?? p.accent }}
                  >
                    {blk(secFooter, 'brand')?.subtext?.trim() || `Motif: ${adatMeta?.motifName}`}
                  </p>
                )}
                {!blkHidden(secFooter, 'brand') && (
                <div style={blkStyle(secFooter, 'brand')} {...studioBlkProps('footer', 'brand')}>
                <BlockAnimInner block={blk(secFooter, 'brand')} triggerOnView active={isCoverOpen} rootRef={observerRootRef}>
                <p className="text-[11px] pt-4 opacity-60" style={{ color: blk(secFooter, 'brand')?.color ?? secFooter.mutedColor ?? p.muted, ...blkSurf(secFooter, 'brand') }}>
                  {blk(secFooter, 'brand')?.text?.trim() || customDesign.footerBrandText?.trim() || 'Undangan digital oleh YouthCreative'}
                </p>
                </BlockAnimInner>
                </div>
                )}
              </ScrollReveal>
            )}
            </div>
            <CanvasElementsOverlay
              elements={customElements}
              sectionId="footer"
              textColor={secFooter.textColor ?? p.text}
              accentColor={secFooter.accentColor ?? p.accent}
              {...widgetOverlayProps}
              {...studioOverlayProps}
            />
          </footer>
          )}
          </>
          ),
          };
          const customPagesNodes = (customDesign.customPages ?? [])
            .filter((cp) => !cp.hidden)
            .map((cp) => (
              <div key={cp.id} className="relative">
                <CustomFeaturePageView
                  page={cp}
                  invitation={invitation}
                  theme={theme}
                  guestName={displayGuest}
                  embedded={embedded}
                  isPlaying={isPlaying}
                  isAutoScrolling={isAutoScrolling}
                  onToggleMusic={handleToggleMusic}
                  onToggleAutoScroll={() => setIsAutoScrolling((prev) => !prev)}
                  onQuickShare={() => void handleQuickShare()}
                  onScrollToSection={handleScrollToSection}
                  onOpenLightbox={(url) => setLightboxUrl(url)}
                  interactiveCanvas={studioInteractive}
                  selectedBlockId={studioSelectedSectionId === cp.id ? studioSelectedBlockId : ''}
                  onBlockPointerDown={
                    studioInteractive
                      ? (blockId, e) => {
                          e.stopPropagation();
                          onStudioSelectCustomPageBlock?.(cp.id, blockId, false);
                        }
                      : undefined
                  }
                  onBlockDoubleClick={
                    studioInteractive
                      ? (blockId, e) => {
                          e.stopPropagation();
                          onStudioSelectCustomPageBlock?.(cp.id, blockId, true);
                        }
                      : undefined
                  }
                />
                <CanvasElementsOverlay
                  elements={customElements}
                  sectionId={cp.id}
                  textColor={cp.textColor ?? p.text}
                  accentColor={cp.accentColor ?? p.accent}
                  {...widgetOverlayProps}
                  {...studioOverlayProps}
                />
              </div>
            ));
          const orderedNodes = bodyOrder.map((secId) => {
            if (secId === 'footer') {
              return (
                <React.Fragment key={secId}>
                  {customPagesNodes}
                  {bodySections[secId]}
                </React.Fragment>
              );
            }
            return <React.Fragment key={secId}>{bodySections[secId]}</React.Fragment>;
          });
          return orderedNodes;
          })()}
          </div>
          {adatRegion && secShowOrnaments(secFooter) && (
            <AdatTumpalBand
              region={adatRegion}
              accentColor={p.accent}
              height={22}
            />
          )}
        </div>
      </div>

      {/* Floating Controls: Auto Scroll, Quick Share, & Music */}
      <div
        className={`${
          embedded ? 'absolute bottom-4 right-4' : 'fixed bottom-5 right-5'
        } z-30 flex items-center gap-2`}
      >
        {feat.enableAutoScroll && isCoverOpen && (
          <button
            type="button"
            onClick={() => setIsAutoScrolling((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-full border shadow-md ${
              adatRegion ? '' : 'backdrop-blur-md'
            } transition-transform duration-300 hover:scale-105 cursor-pointer whitespace-nowrap`}
            style={{
              backgroundColor: isAutoScrolling
                ? p.accent
                : p.isDark
                  ? 'rgba(20,18,16,0.94)'
                  : 'rgba(255,253,249,0.96)',
              borderColor: isAutoScrolling ? p.accent : p.border,
              color: isAutoScrolling ? p.accentInk : p.text,
            }}
            aria-label={isAutoScrolling ? 'Hentikan auto scroll' : feat.autoScrollLabel}
            title={`${feat.autoScrollLabel} (${feat.autoScrollSpeed})`}
          >
            {isAutoScrolling ? <Pause className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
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
            className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-full border shadow-md ${
              adatRegion ? '' : 'backdrop-blur-md'
            } transition-transform duration-300 hover:scale-105 cursor-pointer whitespace-nowrap`}
            style={{
              backgroundColor: p.isDark ? 'rgba(20,18,16,0.94)' : 'rgba(255,253,249,0.96)',
              borderColor: shareFeedback ? p.accent : p.border,
              color: p.text,
            }}
            aria-label={feat.shareButtonLabel}
            title={feat.shareButtonLabel}
          >
            {shareFeedback ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            {!embedded && (
              <span className="text-xs font-medium pr-0.5">
                {shareFeedback || feat.shareButtonLabel}
              </span>
            )}
          </button>
        )}

        {feat.showMusic && (
          <button
            type="button"
            onClick={handleToggleMusic}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full border shadow-md ${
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
              <span className="text-xs font-medium pr-0.5">{isPlaying ? 'Jeda' : feat.musicLabel}</span>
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
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-[#EEF3FB]/25 cursor-pointer"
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
    </ScrollTransitionProvider>
  );
};
