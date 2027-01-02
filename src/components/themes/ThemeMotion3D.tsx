import React, { useEffect, useMemo, useRef, useState } from 'react';

function getReducedMotionFallback(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export type ThemeMotionVariant =
  | 'sora-minimal'
  | 'sora-cloud'
  | 'dalkom-sage'
  | 'dalkom-terracotta'
  | 'kintsugi-obsidian'
  | 'kintsugi-ivory';

interface Theme3DAmbientLayerProps {
  variant: ThemeMotionVariant;
  accent: string;
  secondary?: string;
  reducedMotion: boolean;
  embedded?: boolean;
}

interface ParticleSpec {
  id: number;
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  opacity: number;
  kind: 'petal' | 'diamond' | 'orb' | 'flake';
}

function buildParticles(variant: ThemeMotionVariant): ParticleSpec[] {
  const count = variant.startsWith('kintsugi') ? 22 : variant.startsWith('dalkom') ? 18 : 14;
  return Array.from({ length: count }, (_, idx) => {
    const s1 = Math.sin((idx + 1) * 12.9898) * 43758.5453;
    const s2 = Math.sin((idx + 1) * 78.233) * 43758.5453;
    const s3 = Math.sin((idx + 1) * 45.164) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);

    const kind: ParticleSpec['kind'] = variant.startsWith('kintsugi')
      ? idx % 3 === 0
        ? 'diamond'
        : 'flake'
      : variant.startsWith('dalkom')
        ? idx % 4 === 0
          ? 'diamond'
          : 'petal'
        : variant === 'sora-cloud'
          ? idx % 3 === 0
            ? 'orb'
            : 'diamond'
          : 'diamond';

    return {
      id: idx,
      left: Math.round(r1 * 94) + 3,
      top: Math.round(r2 * 100),
      size:
        kind === 'orb'
          ? 28 + Math.round(r3 * 46)
          : kind === 'petal'
            ? 10 + Math.round(r3 * 12)
            : kind === 'flake'
              ? 6 + Math.round(r3 * 9)
              : 7 + Math.round(r3 * 9),
      duration: 9 + Math.round(r2 * 11),
      delay: -Math.round(r1 * 14),
      driftX: Math.round((r3 - 0.5) * 48),
      opacity:
        variant === 'kintsugi-obsidian'
          ? 0.42 + r3 * 0.44
          : variant.startsWith('kintsugi')
            ? 0.28 + r3 * 0.36
            : kind === 'orb'
              ? 0.14 + r3 * 0.14
              : 0.26 + r3 * 0.32,
      kind,
    };
  });
}

/**
 * Unmistakable, GPU-accelerated ambient 3D depth layer tailored for each of the 6 themes.
 * Uses pure CSS 3D transforms so all 6 themes animate silky-smooth on mobile & desktop.
 */
export const Theme3DAmbientLayer: React.FC<Theme3DAmbientLayerProps> = ({
  variant,
  accent,
  secondary,
  reducedMotion,
  embedded = false,
}) => {
  const particles = useMemo(() => buildParticles(variant), [variant]);
  const isDark = variant === 'kintsugi-obsidian';
  const isLuxury = variant.startsWith('kintsugi');
  const isDalkom = variant.startsWith('dalkom');
  const toneB = secondary || accent;

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className={`${
        embedded ? 'absolute' : 'fixed'
      } inset-0 pointer-events-none overflow-hidden z-[1]`}
      style={{ perspective: '1000px' }}
    >
      {/* Slowly orbiting 3D geometric halo ring */}
      <div
        className="absolute left-1/2 top-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full border yc-3d-ring-orbit"
        style={{
          width: embedded ? '260px' : '520px',
          height: embedded ? '260px' : '520px',
          borderColor: `${accent}${isDark ? '38' : '2A'}`,
          borderWidth: isLuxury ? '1.5px' : '1px',
          boxShadow: isDark
            ? `0 0 60px ${accent}20, inset 0 0 40px ${accent}16`
            : `0 0 40px ${accent}14`,
        }}
      />
      <div
        className="absolute left-1/2 top-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed yc-3d-ring-orbit-reverse"
        style={{
          width: embedded ? '210px' : '410px',
          height: embedded ? '210px' : '410px',
          borderColor: `${toneB}${isDark ? '30' : '22'}`,
        }}
      />

      {/* Sweeping diagonal specular light beam */}
      <div
        className="absolute -inset-y-1/2 -left-1/3 w-[55%] yc-3d-light-sweep"
        style={{
          background: isDark
            ? `linear-gradient(105deg, transparent 0%, ${accent}18 45%, rgba(255,245,214,0.14) 50%, ${accent}12 55%, transparent 100%)`
            : `linear-gradient(105deg, transparent 0%, ${accent}10 46%, rgba(255,255,255,0.42) 50%, ${toneB}0E 54%, transparent 100%)`,
        }}
      />

      {/* Floating 3D drifting petals / gold leaves / geometric diamonds / cloud orbs */}
      {particles.map((p) => {
        const bg =
          p.id % 2 === 0
            ? isDark
              ? `linear-gradient(135deg, #FFF3CC 0%, ${accent} 65%, #7D6220 100%)`
              : `linear-gradient(135deg, ${accent} 0%, ${toneB} 100%)`
            : isDark
              ? `linear-gradient(135deg, ${accent} 0%, #FFE6A3 100%)`
              : `linear-gradient(135deg, ${toneB} 0%, ${accent} 100%)`;

        const style: React.CSSProperties = {
          left: `${p.left}%`,
          top: `${p.top}%`,
          width: `${p.size}px`,
          height:
            p.kind === 'petal'
              ? `${Math.round(p.size * 1.35)}px`
              : p.kind === 'flake'
                ? `${Math.round(p.size * 0.72)}px`
                : `${p.size}px`,
          opacity: p.opacity,
          background:
            p.kind === 'orb'
              ? `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.9), ${toneB}38 60%, transparent 100%)`
              : bg,
          borderRadius:
            p.kind === 'orb'
              ? '9999px'
              : p.kind === 'petal'
                ? '75% 15% 75% 15%'
                : p.kind === 'flake'
                  ? '2px'
                  : '2px',
          boxShadow:
            p.kind === 'orb'
              ? `0 8px 24px ${toneB}25`
              : isDark
                ? `0 0 10px ${accent}70`
                : isDalkom
                  ? `0 4px 10px ${accent}28`
                  : `0 2px 8px ${accent}22`,
          animationDuration: `${p.duration}s`,
          animationDelay: `${p.delay}s`,
          ['--yc-drift-x' as string]: `${p.driftX}px`,
        };

        return (
          <span
            key={p.id}
            className={`absolute ${
              p.kind === 'orb' ? 'yc-3d-orb-drift' : 'yc-3d-tumble'
            }`}
            style={style}
          />
        );
      })}
    </div>
  );
};

interface ThemeScrollDepthBarProps {
  rootRef?: React.RefObject<HTMLDivElement | null>;
  accent: string;
  secondary?: string;
  embedded?: boolean;
}

/**
 * Crisp scroll progress hairline at the top of each invitation viewport.
 */
export const ThemeScrollDepthBar: React.FC<ThemeScrollDepthBarProps> = ({
  rootRef,
  accent,
  secondary,
  embedded = false,
}) => {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = embedded ? rootRef?.current : window;
    if (!el) return;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      let progress = 0;
      if (embedded && rootRef?.current) {
        const node = rootRef.current;
        const max = Math.max(1, node.scrollHeight - node.clientHeight);
        progress = Math.min(1, Math.max(0, node.scrollTop / max));
      } else {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        progress = Math.min(1, Math.max(0, (window.scrollY || 0) / max));
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [embedded, rootRef]);

  return (
    <div
      aria-hidden="true"
      className={`${
        embedded ? 'absolute top-0 inset-x-0' : 'fixed top-0 inset-x-0'
      } h-[3px] z-30 pointer-events-none bg-black/5`}
    >
      <div
        ref={barRef}
        className="h-full origin-left will-change-transform"
        style={{
          transform: 'scaleX(0)',
          backgroundImage: `linear-gradient(90deg, ${accent} 0%, ${secondary || accent} 100%)`,
          boxShadow: `0 0 10px ${accent}80`,
        }}
      />
    </div>
  );
};

interface Theme3DTiltCardProps {
  children: React.ReactNode;
  accent: string;
  className?: string;
  maxTilt?: number;
  perspective?: number;
  glare?: boolean;
  gentle?: boolean;
  isDark?: boolean;
  style?: React.CSSProperties;
}

/**
 * Interactive 3D perspective card with cursor-tracking glossy rim sheen & depth elevation.
 * Smooth on desktop hover, clean and grounded on touch/mobile, zero motion on reduced-motion.
 */
export const Theme3DTiltCard: React.FC<Theme3DTiltCardProps> = ({
  children,
  accent,
  className = '',
  maxTilt = 9,
  perspective = 1100,
  glare = true,
  gentle = false,
  isDark = false,
  style,
}) => {
  const [reduced, setReduced] = useState(getReducedMotionFallback);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState({
    active: false,
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
  });

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setReduced(media.matches);
    const handler = (ev: MediaQueryListEvent) => setReduced(ev.matches);
    media.addEventListener?.('change', handler);
    return () => media.removeEventListener?.('change', handler);
  }, []);

  if (reduced) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const effectiveTilt = gentle ? Math.min(maxTilt, 4.5) : Math.min(maxTilt, 12);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wrapRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setState({
      active: true,
      rx: (0.5 - py) * 2 * effectiveTilt,
      ry: (px - 0.5) * 2 * effectiveTilt,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const onPointerLeave = () => {
    setState({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div
      ref={wrapRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={`relative ${className}`}
      style={{ perspective: `${perspective}px`, ...style }}
    >
      <div
        className="relative w-full h-full will-change-transform rounded-[inherit]"
        style={{
          transformStyle: 'preserve-3d',
          transform: state.active
            ? `rotateX(${state.rx.toFixed(2)}deg) rotateY(${state.ry.toFixed(2)}deg) translateZ(${gentle ? 8 : 16}px) scale(${gentle ? 1.01 : 1.022})`
            : 'rotateX(0deg) rotateY(0deg) translateZ(0px) scale(1)',
          transition: state.active
            ? 'transform 120ms ease-out'
            : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
        {glare && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden z-20"
            style={{
              opacity: state.active ? (isDark ? 0.52 : 0.42) : 0,
              transition: 'opacity 280ms ease',
              background: `radial-gradient(circle at ${state.gx.toFixed(1)}% ${state.gy.toFixed(1)}%, ${
                isDark ? 'rgba(255,244,205,0.52)' : 'rgba(255,255,255,0.72)'
              } 0%, ${accent}34 26%, transparent 62%)`,
            }}
          />
        )}
      </div>
    </div>
  );
};

export type Theme3DRevealMode =
  | 'flip-up'
  | 'door-left'
  | 'door-right'
  | 'depth-zoom'
  | 'tilt-drop';

interface Theme3DRevealProps {
  children: React.ReactNode;
  mode?: Theme3DRevealMode;
  delayMs?: number;
  durationMs?: number;
  reducedMotion: boolean;
  rootRef?: React.RefObject<HTMLDivElement | null>;
  active?: boolean;
  className?: string;
}

/**
 * Unmistakably visible bidirectional 3D perspective unfold on scroll.
 * Sections fold smoothly in from depth, tilt, or hinged book-leaves as you scroll down or up.
 */
export const Theme3DReveal: React.FC<Theme3DRevealProps> = ({
  children,
  mode = 'flip-up',
  delayMs = 0,
  durationMs = 820,
  reducedMotion,
  rootRef,
  active = true,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(reducedMotion);
  const [fromAbove, setFromAbove] = useState(false);
  const visibleRef = useRef(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      visibleRef.current = true;
      setVisible(true);
      return;
    }
    if (!active) {
      visibleRef.current = false;
      setVisible(false);
      return;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      visibleRef.current = true;
      setVisible(true);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const rootTop = entry.rootBounds ? entry.rootBounds.top : 0;
        const rootBottom = entry.rootBounds ? entry.rootBounds.bottom : window.innerHeight;
        if (entry.isIntersecting) {
          if (!visibleRef.current) {
            visibleRef.current = true;
            setVisible(true);
          }
        } else if (visibleRef.current) {
          const mid = (rootTop + rootBottom) / 2;
          const elMid = entry.boundingClientRect.top + entry.boundingClientRect.height / 2;
          setFromAbove(elMid < mid);
          visibleRef.current = false;
          setVisible(false);
        }
      },
      {
        root: rootRef?.current ?? null,
        threshold: [0, 0.04],
        rootMargin: '24px 0px -12px 0px',
      }
    );

    obs.observe(node);
    return () => obs.disconnect();
  }, [reducedMotion, rootRef, active]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  let hiddenTransform = fromAbove
    ? 'translate3d(0, -34px, -70px) rotateX(-20deg) scale(0.92)'
    : 'translate3d(0, 42px, -80px) rotateX(22deg) scale(0.91)';
  let transformOrigin = fromAbove ? 'center top' : 'center bottom';

  switch (mode) {
    case 'door-left':
      hiddenTransform = `translate3d(-38px, ${fromAbove ? -16 : 16}px, -60px) rotateY(24deg) scale(0.93)`;
      transformOrigin = 'left center';
      break;
    case 'door-right':
      hiddenTransform = `translate3d(38px, ${fromAbove ? -16 : 16}px, -60px) rotateY(-24deg) scale(0.93)`;
      transformOrigin = 'right center';
      break;
    case 'depth-zoom':
      hiddenTransform = `translate3d(0, ${fromAbove ? -26 : 32}px, -110px) rotateX(${fromAbove ? -14 : 16}deg) scale(0.86)`;
      transformOrigin = 'center center';
      break;
    case 'tilt-drop':
      hiddenTransform = `translate3d(0, -40px, -65px) rotateX(-24deg) rotateZ(-1.2deg) scale(0.92)`;
      transformOrigin = 'center top';
      break;
    case 'flip-up':
    default:
      break;
  }

  return (
    <div
      ref={ref}
      className={className}
      style={{ perspective: '1200px' }}
    >
      <div
        className="w-full h-full will-change-transform"
        style={{
          transformOrigin,
          opacity: visible ? 1 : 0,
          transform: visible
            ? 'translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(1)'
            : hiddenTransform,
          transitionProperty: 'opacity, transform',
          transitionDuration: `${visible ? durationMs : 280}ms`,
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          transitionDelay: visible ? `${delayMs}ms` : '0ms',
        }}
      >
        {children}
      </div>
    </div>
  );
};

interface Theme3DFlipDigitProps {
  value: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 3D split-flap hinge countdown numeral — visibly flips every second with perspective!
 */
export const Theme3DFlipDigit: React.FC<Theme3DFlipDigitProps> = ({
  value,
  className = '',
  style,
}) => (
  <span
    className="relative inline-flex items-center justify-center overflow-hidden px-1 py-0.5 rounded-md"
    style={{ perspective: '420px' }}
  >
    <span
      key={value}
      className={`inline-block yc-3d-flip-digit tabular-nums ${className}`}
      style={style}
    >
      {value}
    </span>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 h-px opacity-15"
      style={{ backgroundColor: 'currentColor' }}
    />
  </span>
);

interface Theme3DCoverStageProps {
  isOpen: boolean;
  variant: ThemeMotionVariant;
  bgColor: string;
  accent: string;
  border: string;
  embedded?: boolean;
  reducedMotion: boolean;
  monogram: string;
  children: React.ReactNode;
}

/**
 * Dramatic true-3D double-leaf cover gate!
 * Stays mounted while doors swing wide open in 3D perspective (`rotateY(±104deg)`),
 * revealing the glowing invitation stage behind.
 */
export const Theme3DCoverStage: React.FC<Theme3DCoverStageProps> = ({
  isOpen,
  variant,
  bgColor,
  accent,
  border,
  embedded = false,
  reducedMotion,
  monogram,
  children,
}) => {
  const [unmounted, setUnmounted] = useState(isOpen);

  useEffect(() => {
    if (!isOpen) {
      setUnmounted(false);
      return;
    }
    const timeout = window.setTimeout(
      () => setUnmounted(true),
      reducedMotion ? 80 : 1220
    );
    return () => window.clearTimeout(timeout);
  }, [isOpen, reducedMotion]);

  if (unmounted) return null;

  const isDark = variant === 'kintsugi-obsidian';
  const isKintsugi = variant.startsWith('kintsugi');
  const isSora = variant.startsWith('sora');

  const panelBg = isDark
    ? `linear-gradient(155deg, ${bgColor} 0%, #15141A 52%, ${bgColor} 100%)`
    : variant === 'sora-cloud'
      ? `linear-gradient(155deg, #FFFFFF 0%, #EDF3FC 55%, ${bgColor} 100%)`
      : `linear-gradient(155deg, #FFFFFF 0%, ${bgColor} 58%, #EFE9DC 100%)`;

  const doorAngle = isKintsugi ? 108 : isSora ? 96 : 102;
  const doorTransition = reducedMotion
    ? 'none'
    : 'transform 1120ms cubic-bezier(0.22, 1, 0.36, 1), opacity 800ms ease, box-shadow 900ms ease';

  return (
    <div
      className={`${
        embedded ? 'absolute' : 'fixed'
      } inset-0 z-40 overflow-hidden ${isOpen ? 'pointer-events-none' : 'pointer-events-auto'}`}
      style={{ perspective: '1500px' }}
    >
      {/* Left 3D Door Leaf */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1/2 border-r will-change-transform"
        style={{
          backgroundImage: panelBg,
          borderColor: `${accent}${isKintsugi ? 'AA' : '55'}`,
          transformOrigin: 'left center',
          transform: isOpen
            ? `rotateY(-${doorAngle}deg) translateZ(16px)`
            : 'rotateY(0deg) translateZ(0px)',
          boxShadow: isOpen
            ? '28px 0 60px rgba(0,0,0,0.34)'
            : `inset -18px 0 38px ${isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,27,61,0.06)'}`,
          backfaceVisibility: 'hidden',
          transition: doorTransition,
        }}
      >
        <div
          className="absolute inset-3 sm:inset-5 rounded-l-2xl border"
          style={{ borderColor: `${accent}${isKintsugi ? '60' : '32'}` }}
        />
        {isKintsugi && (
          <svg
            aria-hidden="true"
            viewBox="0 0 120 400"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full opacity-45"
          >
            <path
              d="M0 90 L38 118 L72 104 L120 158 M18 280 L64 252 L96 296 L120 278"
              fill="none"
              stroke={accent}
              strokeWidth="1.2"
            />
          </svg>
        )}
      </div>

      {/* Right 3D Door Leaf */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 w-1/2 border-l will-change-transform"
        style={{
          backgroundImage: panelBg,
          borderColor: `${accent}${isKintsugi ? 'AA' : '55'}`,
          transformOrigin: 'right center',
          transform: isOpen
            ? `rotateY(${doorAngle}deg) translateZ(16px)`
            : 'rotateY(0deg) translateZ(0px)',
          boxShadow: isOpen
            ? '-28px 0 60px rgba(0,0,0,0.34)'
            : `inset 18px 0 38px ${isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,27,61,0.06)'}`,
          backfaceVisibility: 'hidden',
          transition: doorTransition,
        }}
      >
        <div
          className="absolute inset-3 sm:inset-5 rounded-r-2xl border"
          style={{ borderColor: `${accent}${isKintsugi ? '60' : '32'}` }}
        />
        {isKintsugi && (
          <svg
            aria-hidden="true"
            viewBox="0 0 120 400"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full opacity-45"
          >
            <path
              d="M0 158 L44 134 L82 178 L120 132 M0 278 L46 244 L78 268 L120 226"
              fill="none"
              stroke={accent}
              strokeWidth="1.2"
            />
          </svg>
        )}
      </div>

      {/* Luminous 3D parting seam flash along the door split */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 z-20"
        style={{
          width: isOpen ? '6px' : '2px',
          background: `linear-gradient(180deg, transparent 0%, ${accent} 45%, #FFFFFF 50%, ${accent} 55%, transparent 100%)`,
          boxShadow: `0 0 28px ${accent}`,
          opacity: isOpen ? 0 : 0.55,
          transition: reducedMotion
            ? 'none'
            : 'opacity 520ms ease, width 520ms ease',
        }}
      />

      {/* Inner Cover Foreground Content (lifts & recedes gracefully in 3D as doors open) */}
      <div
        id="inv-sec-cover"
        className="relative z-10 w-full h-full will-change-transform"
        style={{
          opacity: isOpen ? 0 : 1,
          transform: isOpen
            ? 'translate3d(0, -14px, 90px) scale(1.06)'
            : 'translate3d(0, 0, 0) scale(1)',
          transition: reducedMotion
            ? 'none'
            : 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
          borderColor: border,
        }}
      >
        {children}
      </div>
    </div>
  );
};

interface PublicHero3DBackdropProps {
  reducedMotion: boolean;
}

/**
 * Subtle floating 3D geometric frames & cobalt depth orbs in the YouthCreative public Hero.
 * Preserves the #192D73 -> #2352C4 blue palette strictly while giving unmistakable depth.
 */
export const PublicHero3DBackdrop: React.FC<PublicHero3DBackdropProps> = ({ reducedMotion }) => {
  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
      style={{ perspective: '1200px' }}
    >
      {/* Floating cobalt aura sphere top-right */}
      <div
        className="absolute -top-20 -right-12 w-72 h-72 sm:w-96 sm:h-96 rounded-full yc-3d-orb-drift"
        style={{
          background:
            'radial-gradient(circle at 35% 35%, rgba(35,82,196,0.18) 0%, rgba(25,45,115,0.06) 52%, transparent 74%)',
          animationDuration: '14s',
          ['--yc-drift-x' as string]: '24px',
        }}
      />
      {/* Floating navy aura sphere bottom-left */}
      <div
        className="absolute -bottom-24 -left-16 w-64 h-64 sm:w-80 sm:h-80 rounded-full yc-3d-orb-drift"
        style={{
          background:
            'radial-gradient(circle at 40% 40%, rgba(25,45,115,0.14) 0%, rgba(35,82,196,0.05) 55%, transparent 75%)',
          animationDuration: '16s',
          animationDelay: '-5s',
          ['--yc-drift-x' as string]: '-20px',
        }}
      />
      {/* Orbiting 3D hairline ring behind hero copy */}
      <div
        className="hidden md:block absolute top-[14%] left-[4%] w-64 h-64 rounded-full border border-[#2352C4]/18 yc-3d-ring-orbit"
      />
      {/* Floating glass diamond card accent */}
      <div
        className="hidden lg:block absolute bottom-[14%] left-[38%] w-16 h-16 rounded-2xl border border-[#2352C4]/22 bg-white/35 backdrop-blur-xs shadow-[0_12px_32px_rgba(25,45,115,0.1)] yc-3d-float-card"
      />
      <div
        className="hidden sm:block absolute top-[20%] right-[44%] w-9 h-9 rounded-xl border border-[#192D73]/16 bg-[#2352C4]/8 backdrop-blur-xs yc-3d-float-card-alt"
      />
    </div>
  );
};
