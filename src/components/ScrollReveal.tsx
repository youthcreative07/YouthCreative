import React, { useContext, useEffect, useRef, useState } from 'react';
import type { SectionScrollTransition } from '../types';

export type RevealVariant =
  | 'fade-up'
  | 'fade-down'
  | 'fade-left'
  | 'fade-right'
  | 'zoom-soft'
  | 'blur-focus'
  | 'clip-curtain'
  | 'kinetic-reveal'
  | 'mask-slide'
  | 'line-expand'
  | 'fade';

const ScrollTransitionContext = React.createContext<SectionScrollTransition | undefined>(undefined);

export const ScrollTransitionProvider: React.FC<{
  transition?: SectionScrollTransition;
  children: React.ReactNode;
}> = ({ transition, children }) => (
  <ScrollTransitionContext.Provider value={transition}>
    {children}
  </ScrollTransitionContext.Provider>
);

interface ScrollRevealProps {
  children?: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  className?: string;
  style?: React.CSSProperties;
  rootRef?: React.RefObject<HTMLDivElement | null>;
  bidirectional?: boolean;
  active?: boolean;
  distance?: number;
  threshold?: number;
  withBlur?: boolean;
}

/**
 * Bi-directional editorial scroll reveal engine.
 * - Enters smoothly from below when scrolling down, and from above when scrolling back up.
 * - Uses hysteresis (only resets once completely outside the viewport) so tall blocks
 *   never flicker or fade out while still partially visible.
 * - GPU-composited properties only, respecting prefers-reduced-motion.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'fade-up',
  delay = 0,
  duration = 720,
  className = '',
  style,
  rootRef,
  bidirectional = true,
  active = true,
  distance = 28,
  threshold = 0.06,
  withBlur = false,
}) => {
  const ctxTransition = useContext(ScrollTransitionContext);
  const disableTransition = ctxTransition === 'none';
  const effectiveVariant: RevealVariant =
    ctxTransition &&
    ctxTransition !== 'luxury' &&
    ctxTransition !== 'none' &&
    variant !== 'line-expand'
      ? ctxTransition
      : variant;

  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [exitDirection, setExitDirection] = useState<'below' | 'above'>('below');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isCompactOrTouch, setIsCompactOrTouch] = useState(false);
  const isVisibleRef = useRef(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (media) {
      setPrefersReducedMotion(media.matches);
      const handler = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
      media.addEventListener?.('change', handler);
      const compactMedia = window.matchMedia?.('(max-width: 768px), (hover: none) and (pointer: coarse)');
      if (compactMedia) {
        setIsCompactOrTouch(compactMedia.matches);
        const compactHandler = (event: MediaQueryListEvent) => setIsCompactOrTouch(event.matches);
        compactMedia.addEventListener?.('change', compactHandler);
        return () => {
          media.removeEventListener?.('change', handler);
          compactMedia.removeEventListener?.('change', compactHandler);
        };
      }
      return () => media.removeEventListener?.('change', handler);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || disableTransition) {
      isVisibleRef.current = true;
      setIsVisible(true);
      return;
    }

    if (!active) {
      isVisibleRef.current = false;
      setIsVisible(false);
      return;
    }

    const node = ref.current;
    if (!node) return;
    const rootEl = rootRef?.current ?? null;

    // Immediately show elements already within (or right next to) the viewport so initial scroll never stalls
    const rect = node.getBoundingClientRect();
    const rootTopInitial = rootEl ? rootEl.getBoundingClientRect().top : 0;
    const rootBottomInitial = rootEl ? rootEl.getBoundingClientRect().bottom : window.innerHeight;
    if (rect.top <= rootBottomInitial + 100 && rect.bottom >= rootTopInitial - 40) {
      isVisibleRef.current = true;
      setIsVisible(true);
      if (isCompactOrTouch || !bidirectional) return;
    }

    const allowBidirectional = bidirectional && !isCompactOrTouch;
    const enterThreshold = Math.min(0.08, Math.max(0.01, threshold));

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        const rootTop = entry.rootBounds ? entry.rootBounds.top : 0;
        const rootBottom = entry.rootBounds ? entry.rootBounds.bottom : window.innerHeight;

        if (entry.isIntersecting) {
          if (!isVisibleRef.current) {
            isVisibleRef.current = true;
            setIsVisible(true);
          }
          if (!allowBidirectional) {
            observer.disconnect();
          }
        } else if (allowBidirectional && isVisibleRef.current) {
          const mid = (rootTop + rootBottom) / 2;
          const elementMid = entry.boundingClientRect.top + entry.boundingClientRect.height / 2;
          setExitDirection(elementMid < mid ? 'above' : 'below');
          isVisibleRef.current = false;
          setIsVisible(false);
        }
      },
      {
        root: rootEl,
        threshold: [0, enterThreshold],
        rootMargin: isCompactOrTouch ? '120px 0px 120px 0px' : '64px 0px 64px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [rootRef, bidirectional, active, threshold, prefersReducedMotion, disableTransition, isCompactOrTouch]);

  const effectiveDistance = isCompactOrTouch ? Math.min(18, distance) : distance;
  const fromAbove = exitDirection === 'above';
  let hiddenTransform = fromAbove
    ? `translate3d(0, -${Math.round(effectiveDistance * 0.78)}px, 0)`
    : `translate3d(0, ${effectiveDistance}px, 0)`;
  let hiddenClipPath: string | undefined;
  let visibleClipPath: string | undefined;
  const useBlur =
    !isCompactOrTouch &&
    (withBlur || effectiveVariant === 'blur-focus' || effectiveVariant === 'kinetic-reveal');

  switch (effectiveVariant) {
    case 'fade-up':
      hiddenTransform = fromAbove
        ? `translate3d(0, -${Math.round(effectiveDistance * 0.78)}px, 0) scale(0.985)`
        : `translate3d(0, ${effectiveDistance}px, 0) scale(0.985)`;
      break;
    case 'fade-down':
      hiddenTransform = fromAbove
        ? `translate3d(0, -${effectiveDistance}px, 0) scale(0.985)`
        : `translate3d(0, ${Math.round(effectiveDistance * 0.78)}px, 0) scale(0.985)`;
      break;
    case 'fade-left':
      hiddenTransform = `translate3d(-${Math.round(effectiveDistance * 1.05)}px, ${fromAbove ? -8 : 8}px, 0) scale(0.98)`;
      break;
    case 'fade-right':
      hiddenTransform = `translate3d(${Math.round(effectiveDistance * 1.05)}px, ${fromAbove ? -8 : 8}px, 0) scale(0.98)`;
      break;
    case 'zoom-soft':
      hiddenTransform = `translate3d(0, ${fromAbove ? -14 : 18}px, 0) scale(0.95)`;
      break;
    case 'blur-focus':
      hiddenTransform = `translate3d(0, ${fromAbove ? -14 : 18}px, 0) scale(0.97)`;
      break;
    case 'kinetic-reveal':
      hiddenTransform = isCompactOrTouch
        ? `translate3d(0, ${fromAbove ? -14 : 18}px, 0) scale(0.97)`
        : fromAbove
          ? `translate3d(0, -${Math.round(effectiveDistance * 0.85)}px, 0) scale(0.96) rotateX(-6deg)`
          : `translate3d(0, ${Math.round(effectiveDistance * 1.05)}px, 0) scale(0.96) rotateX(7deg)`;
      break;
    case 'mask-slide':
      hiddenTransform = `translate3d(0, ${fromAbove ? -16 : 20}px, 0)`;
      if (!isCompactOrTouch) {
        hiddenClipPath = fromAbove ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)';
        visibleClipPath = 'inset(0% 0% 0% 0%)';
      }
      break;
    case 'clip-curtain':
      hiddenTransform = `translate3d(0, ${fromAbove ? -10 : 12}px, 0) scale(1.02)`;
      if (!isCompactOrTouch) {
        hiddenClipPath = fromAbove
          ? 'inset(0% 0% 24% 0% round 14px)'
          : 'inset(24% 0% 0% 0% round 14px)';
        visibleClipPath = 'inset(0% 0% 0% 0% round 14px)';
      }
      break;
    case 'line-expand':
      hiddenTransform = 'scaleX(0)';
      break;
    case 'fade':
      hiddenTransform = 'translate3d(0, 0, 0)';
      break;
  }

  const editorialEase = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const effectiveDelay = isVisible ? (isCompactOrTouch ? Math.min(delay, 90) : delay) : 0;
  const effectiveDuration = isVisible
    ? isCompactOrTouch
      ? Math.min(duration, 480)
      : Math.min(duration, 650)
    : 200;

  const animatedStyle: React.CSSProperties =
    prefersReducedMotion || disableTransition
      ? { ...style }
      : {
          ...style,
          opacity: isVisible ? 1 : effectiveVariant === 'clip-curtain' || effectiveVariant === 'mask-slide' ? 0.2 : 0,
          transform: isVisible
            ? effectiveVariant === 'line-expand'
              ? 'scaleX(1)'
              : 'translate3d(0, 0, 0) scale(1)'
            : hiddenTransform,
          filter: useBlur ? (isVisible ? 'blur(0px)' : 'blur(3px)') : undefined,
          clipPath: hiddenClipPath ? (isVisible ? visibleClipPath : hiddenClipPath) : undefined,
          transitionProperty: [
            'opacity',
            'transform',
            useBlur ? 'filter' : '',
            hiddenClipPath ? 'clip-path' : '',
          ]
            .filter(Boolean)
            .join(', '),
          transitionDuration: `${effectiveDuration}ms`,
          transitionTimingFunction: editorialEase,
          transitionDelay: `${effectiveDelay}ms`,
          willChange: isVisible ? 'auto' : 'opacity, transform',
          transformOrigin: effectiveVariant === 'line-expand' ? 'center center' : fromAbove ? 'center bottom' : 'center top',
        };

  return (
    <div ref={ref} className={className} style={animatedStyle}>
      {children}
    </div>
  );
};
