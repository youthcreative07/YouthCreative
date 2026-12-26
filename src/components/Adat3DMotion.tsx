import React, { useEffect, useRef, useState } from 'react';
import { renderRegionalCrownSvg } from './AdatOrnamentLayer';
import type { AdatRegionKey } from '../types';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setReduced(media.matches);
    const handler = (event: MediaQueryListEvent) => setReduced(event.matches);
    media.addEventListener?.('change', handler);
    return () => media.removeEventListener?.('change', handler);
  }, []);

  return reduced;
}

interface Adat3DTiltStageProps {
  children: React.ReactNode;
  region?: AdatRegionKey;
  accentColor: string;
  className?: string;
  maxTilt?: number;
  perspective?: number;
  /** Kept for API compatibility; cards stay crisp and grounded at rest. */
  ambient?: boolean;
  /** Show subtle glossy rim highlight tracking pointer on hover */
  glare?: boolean;
  /** Restrained tilt when user is typing/interacting inside (e.g. RSVP form) */
  gentle?: boolean;
  delayMs?: number;
  style?: React.CSSProperties;
}

/**
 * Grounded luxury 3D stationery stage: razor-sharp and flat at rest,
 * smoothly tilting with realistic bevel sheen ONLY on pointer hover.
 */
export const Adat3DTiltStage: React.FC<Adat3DTiltStageProps> = ({
  children,
  accentColor,
  className = '',
  maxTilt = 7,
  perspective = 1200,
  glare = true,
  gentle = false,
  style,
}) => {
  const reduced = usePrefersReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [hoverState, setHoverState] = useState<{
    active: boolean;
    rx: number;
    ry: number;
    gx: number;
    gy: number;
  }>({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });

  if (reduced) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }

  const effectiveTilt = gentle ? Math.min(maxTilt, 2.5) : Math.min(maxTilt, 8.5);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wrapperRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const ry = (px - 0.5) * 2 * effectiveTilt;
    const rx = (0.5 - py) * 2 * effectiveTilt;
    setHoverState({
      active: true,
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const handlePointerLeave = () => {
    setHoverState({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const interactiveTransform = hoverState.active
    ? `rotateX(${hoverState.rx.toFixed(2)}deg) rotateY(${hoverState.ry.toFixed(2)}deg) translateZ(${gentle ? 4 : 10}px)`
    : 'rotateX(0deg) rotateY(0deg) translateZ(0px)';

  return (
    <div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative ${className}`}
      style={{
        perspective: `${perspective}px`,
        ...style,
      }}
    >
      <div
        className="relative w-full h-full will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          transform: interactiveTransform,
          transition: hoverState.active
            ? 'transform 140ms ease-out'
            : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}

        {glare && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden z-20"
            style={{
              opacity: hoverState.active ? 0.38 : 0,
              transition: 'opacity 300ms ease',
              background: `radial-gradient(circle at ${hoverState.gx.toFixed(1)}% ${hoverState.gy.toFixed(1)}%, rgba(255,250,235,0.45) 0%, ${accentColor}28 24%, transparent 60%)`,
            }}
          />
        )}
      </div>
    </div>
  );
};

export type Adat3DRevealMode =
  | 'flip-up'
  | 'flip-down'
  | 'book-left'
  | 'book-right'
  | 'depth-zoom'
  | 'prism-tilt';

interface Adat3DScrollStageProps {
  children: React.ReactNode;
  mode?: Adat3DRevealMode;
  delay?: number;
  duration?: number;
  rootRef?: React.RefObject<HTMLDivElement | null>;
  active?: boolean;
  className?: string;
}

/**
 * Restrained one-shot 3D perspective unfold entrance when scrolling into view.
 * Locks completely crisp and legible once revealed.
 */
export const Adat3DScrollStage: React.FC<Adat3DScrollStageProps> = ({
  children,
  mode = 'flip-up',
  delay = 0,
  duration = 820,
  rootRef,
  active = true,
  className = '',
}) => {
  const reduced = usePrefersReducedMotion();
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    if (!active) return;
    const el = nodeRef.current;
    if (!el || visible) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        root: rootRef?.current ?? null,
        threshold: 0.08,
        rootMargin: '0px 0px -16px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced, active, rootRef, visible]);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  let hiddenTransform = 'translate3d(0, 26px, -36px) rotateX(12deg) scale(0.97)';
  let transformOrigin = 'center bottom';

  switch (mode) {
    case 'flip-down':
      hiddenTransform = 'translate3d(0, -22px, -32px) rotateX(-11deg) scale(0.97)';
      transformOrigin = 'center top';
      break;
    case 'book-left':
      hiddenTransform = 'translate3d(-24px, 8px, -36px) rotateY(14deg) scale(0.97)';
      transformOrigin = 'left center';
      break;
    case 'book-right':
      hiddenTransform = 'translate3d(24px, 8px, -36px) rotateY(-14deg) scale(0.97)';
      transformOrigin = 'right center';
      break;
    case 'depth-zoom':
      hiddenTransform = 'translate3d(0, 18px, -54px) rotateX(8deg) scale(0.93)';
      transformOrigin = 'center center';
      break;
    case 'prism-tilt':
      hiddenTransform = 'translate3d(0, 20px, -40px) rotateX(10deg) rotateY(-6deg) scale(0.96)';
      transformOrigin = 'center center';
      break;
    case 'flip-up':
    default:
      break;
  }

  return (
    <div
      ref={nodeRef}
      className={className}
      style={{
        perspective: '1300px',
      }}
    >
      <div
        className="w-full h-full will-change-transform"
        style={{
          transformOrigin,
          opacity: visible ? 1 : 0,
          transform: visible
            ? 'translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) scale(1)'
            : hiddenTransform,
          transitionProperty: 'opacity, transform',
          transitionDuration: `${duration}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          transitionDelay: visible ? `${delay}ms` : '0ms',
        }}
      >
        {children}
      </div>
    </div>
  );
};

interface Adat3DFlipDigitProps {
  value: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Refined split-flap gilded countdown numeral with subtle center hinge crease.
 */
export const Adat3DFlipDigit: React.FC<Adat3DFlipDigitProps> = ({
  value,
  className = '',
  style,
}) => (
  <span
    className="inline-block relative px-1.5 py-0.5 rounded-[4px]"
    style={{ perspective: '420px' }}
  >
    <span
      key={value}
      className={`inline-block adat-3d-flip-digit tabular-nums ${className}`}
      style={style}
    >
      {value}
    </span>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 top-1/2 h-px opacity-20"
      style={{ backgroundColor: 'currentColor' }}
    />
  </span>
);

interface Adat3DCoverDoorsProps {
  isOpen: boolean;
  accentColor: string;
  bgColor: string;
  region?: AdatRegionKey;
  isDark?: boolean;
}

/**
 * Solid carved double-leaf ceremonial palace doors for Adat invitation covers.
 * Swings smoothly open in true 3D perspective when the guest clicks "Buka Undangan",
 * parting to reveal the live WebGL 3D cultural centerpiece behind.
 */
export const Adat3DCoverDoors: React.FC<Adat3DCoverDoorsProps> = ({
  isOpen,
  accentColor,
  bgColor,
  region,
  isDark = true,
}) => {
  const reduced = usePrefersReducedMotion();
  if (reduced) return null;

  const panelBase = isDark
    ? `linear-gradient(160deg, ${bgColor} 0%, #120d0a 52%, ${bgColor} 100%)`
    : `linear-gradient(160deg, ${bgColor} 0%, #f3ece0 52%, ${bgColor} 100%)`;

  const woodGrain = `repeating-linear-gradient(90deg, ${accentColor}0D 0px, ${accentColor}0D 2px, transparent 2px, transparent 14px)`;

  const panelShadowLeft = isOpen
    ? '18px 0 42px rgba(0,0,0,0.48)'
    : 'inset -18px 0 36px rgba(0,0,0,0.28)';
  const panelShadowRight = isOpen
    ? '-18px 0 42px rgba(0,0,0,0.48)'
    : 'inset 18px 0 36px rgba(0,0,0,0.28)';

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 z-30 pointer-events-none flex overflow-hidden"
      style={{ perspective: '1600px' }}
    >
      {/* Left Carved Door Leaf */}
      <div
        className="w-1/2 h-full relative will-change-transform border-r-2"
        style={{
          transformOrigin: 'left center',
          transform: isOpen ? 'rotateY(-98deg)' : 'rotateY(0deg)',
          backgroundImage: `${woodGrain}, ${panelBase}`,
          borderColor: `${accentColor}C4`,
          boxShadow: panelShadowLeft,
          backfaceVisibility: 'hidden',
          transition: 'transform 1180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 900ms ease',
        }}
      >
        {/* Outer brass molding frame */}
        <div
          className="absolute inset-3 sm:inset-5 border-2 rounded-sm"
          style={{ borderColor: `${accentColor}90` }}
        >
          {/* Inner recessed molding */}
          <div
            className="absolute inset-2.5 sm:inset-3.5 border rounded-sm"
            style={{
              borderColor: `${accentColor}52`,
              boxShadow: isDark
                ? 'inset 0 0 28px rgba(0,0,0,0.45)'
                : `inset 0 0 22px ${accentColor}1E`,
            }}
          />
        </div>
        {/* Brass door pull ring on inner edge */}
        <div
          className="absolute top-1/2 -translate-y-1/2 right-4 sm:right-6 w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2"
          style={{
            borderColor: accentColor,
            backgroundColor: isDark ? '#1a140e' : '#faf6ee',
            boxShadow: `0 0 12px ${accentColor}55`,
          }}
        />
      </div>

      {/* Right Carved Door Leaf */}
      <div
        className="w-1/2 h-full relative will-change-transform border-l-2"
        style={{
          transformOrigin: 'right center',
          transform: isOpen ? 'rotateY(98deg)' : 'rotateY(0deg)',
          backgroundImage: `${woodGrain}, ${panelBase}`,
          borderColor: `${accentColor}C4`,
          boxShadow: panelShadowRight,
          backfaceVisibility: 'hidden',
          transition: 'transform 1180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 900ms ease',
        }}
      >
        <div
          className="absolute inset-3 sm:inset-5 border-2 rounded-sm"
          style={{ borderColor: `${accentColor}90` }}
        >
          <div
            className="absolute inset-2.5 sm:inset-3.5 border rounded-sm"
            style={{
              borderColor: `${accentColor}52`,
              boxShadow: isDark
                ? 'inset 0 0 28px rgba(0,0,0,0.45)'
                : `inset 0 0 22px ${accentColor}1E`,
            }}
          />
        </div>
        <div
          className="absolute top-1/2 -translate-y-1/2 left-4 sm:left-6 w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2"
          style={{
            borderColor: accentColor,
            backgroundColor: isDark ? '#1a140e' : '#faf6ee',
            boxShadow: `0 0 12px ${accentColor}55`,
          }}
        />
      </div>

      {/* Center Embossed Palace Crest Seal (fades & parts softly as doors open) */}
      {region && (
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center rounded-full border-2"
          style={{
            width: 82,
            height: 82,
            backgroundColor: bgColor,
            borderColor: accentColor,
            boxShadow: `0 8px 30px rgba(0,0,0,0.38), 0 0 24px ${accentColor}38`,
            opacity: isOpen ? 0 : 1,
            transform: isOpen
              ? 'translate(-50%, -50%) scale(1.22)'
              : 'translate(-50%, -50%) scale(1)',
            transition: 'opacity 420ms ease, transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {renderRegionalCrownSvg(region, accentColor, 'w-11 h-7')}
        </div>
      )}
    </div>
  );
};
