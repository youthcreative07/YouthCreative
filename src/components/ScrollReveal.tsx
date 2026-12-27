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
  const isVisibleRef = useRef(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setPrefersReducedMotion(media.matches);
    const handler = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    media.addEventListener?.('change', handler);
    return () => media.removeEventListener?.('change', handler);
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

    const enterThreshold = Math.min(0.18, Math.max(0.02, threshold));
    const thresholds = Array.from(new Set([0, enterThreshold, 0.14]));

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        const rootTop = entry.rootBounds ? entry.rootBounds.top : 0;
        const rootBottom = entry.rootBounds ? entry.rootBounds.bottom : window.innerHeight;
        const viewportH = Math.max(1, rootBottom - rootTop);
        const isTallBlock = entry.boundingClientRect.height > viewportH * 0.65;

        if (entry.isIntersecting) {
          const enoughInView =
            entry.intersectionRatio >= enterThreshold ||
            (isTallBlock && entry.intersectionRect.height >= 40);

          if (enoughInView && !isVisibleRef.current) {
            isVisibleRef.current = true;
            setIsVisible(true);
          }
        } else if (bidirectional && isVisibleRef.current) {
          // Only reset after the element is 100% outside the viewport so it never flickers
          const mid = (rootTop + rootBottom) / 2;
          const elementMid = entry.boundingClientRect.top + entry.boundingClientRect.height / 2;
          setExitDirection(elementMid < mid ? 'above' : 'below');
          isVisibleRef.current = false;
          setIsVisible(false);
        }
      },
      {
        root: rootEl,
        threshold: thresholds,
        rootMargin: '12px 0px -12px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [rootRef, bidirectional, active, threshold, prefersReducedMotion, disableTransition]);

  const fromAbove = exitDirection === 'above';
  let hiddenTransform = fromAbove
    ? `translate3d(0, -${Math.round(distance * 0.78)}px, 0)`
    : `translate3d(0, ${distance}px, 0)`;
  let hiddenClipPath: string | undefined;
  let visibleClipPath: string | undefined;
  const useBlur = withBlur || effectiveVariant === 'blur-focus' || effectiveVariant === 'kinetic-reveal';

  switch (effectiveVariant) {
    case 'fade-up':
      hiddenTransform = fromAbove
        ? `translate3d(0, -${Math.round(distance * 0.78)}px, 0) scale(0.985)`
        : `translate3d(0, ${distance}px, 0) scale(0.985)`;
      break;
    case 'fade-down':
      hiddenTransform = fromAbove
        ? `translate3d(0, -${distance}px, 0) scale(0.985)`
        : `translate3d(0, ${Math.round(distance * 0.78)}px, 0) scale(0.985)`;
      break;
    case 'fade-left':
      hiddenTransform = `translate3d(-${Math.round(distance * 1.1)}px, ${fromAbove ? -10 : 10}px, 0) scale(0.98)`;
      break;
    case 'fade-right':
      hiddenTransform = `translate3d(${Math.round(distance * 1.1)}px, ${fromAbove ? -10 : 10}px, 0) scale(0.98)`;
      break;
    case 'zoom-soft':
      hiddenTransform = `translate3d(0, ${fromAbove ? -16 : 20}px, 0) scale(0.94)`;
      break;
    case 'blur-focus':
      hiddenTransform = `translate3d(0, ${fromAbove ? -16 : 22}px, 0) scale(0.96)`;
      break;
    case 'kinetic-reveal':
      hiddenTransform = fromAbove
        ? `translate3d(0, -${Math.round(distance * 0.9)}px, 0) scale(0.95) rotateX(-8deg)`
        : `translate3d(0, ${Math.round(distance * 1.15)}px, 0) scale(0.95) rotateX(9deg)`;
      break;
    case 'mask-slide':
      hiddenTransform = `translate3d(0, ${fromAbove ? -18 : 22}px, 0)`;
      hiddenClipPath = fromAbove ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)';
      visibleClipPath = 'inset(0% 0% 0% 0%)';
      break;
    case 'clip-curtain':
      hiddenTransform = `translate3d(0, ${fromAbove ? -12 : 14}px, 0) scale(1.03)`;
      hiddenClipPath = fromAbove
        ? 'inset(0% 0% 24% 0% round 14px)'
        : 'inset(24% 0% 0% 0% round 14px)';
      visibleClipPath = 'inset(0% 0% 0% 0% round 14px)';
      break;
    case 'line-expand':
      hiddenTransform = 'scaleX(0)';
      break;
    case 'fade':
      hiddenTransform = 'translate3d(0, 0, 0)';
      break;
  }

  const editorialEase = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const effectiveDelay = isVisible ? delay : 0;
  // Exit transition is fast when already offscreen so re-entry from the opposite side is crisp
  const effectiveDuration = isVisible ? duration : 240;

  const animatedStyle: React.CSSProperties =
    prefersReducedMotion || disableTransition
      ? { ...style }
      : {
          ...style,
          opacity: isVisible ? 1 : effectiveVariant === 'clip-curtain' || effectiveVariant === 'mask-slide' ? 0.15 : 0,
          transform: isVisible
            ? effectiveVariant === 'line-expand'
              ? 'scaleX(1)'
              : 'translate3d(0, 0, 0) scale(1) rotateX(0deg)'
            : hiddenTransform,
          filter: useBlur ? (isVisible ? 'blur(0px)' : 'blur(6px)') : undefined,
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
          willChange: [
            'opacity',
            'transform',
            useBlur ? 'filter' : '',
            hiddenClipPath ? 'clip-path' : '',
          ]
            .filter(Boolean)
            .join(', '),
          transformOrigin: effectiveVariant === 'line-expand' ? 'center center' : fromAbove ? 'center bottom' : 'center top',
          perspective: '1000px',
        };

  return (
    <div ref={ref} className={className} style={animatedStyle}>
      {children}
    </div>
  );
};
