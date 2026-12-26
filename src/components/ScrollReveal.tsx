import React, { useEffect, useRef, useState } from 'react';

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
 * After Effects-inspired motion graphics engine for React.
 * Supports kinetic typography reveals, cinematic mask slides, multi-layer depth,
 * and high-end easing curves. Fully respects prefers-reduced-motion.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'fade-up',
  delay = 0,
  duration = 850,
  className = '',
  style,
  rootRef,
  bidirectional = true,
  active = true,
  distance = 34,
  threshold = 0.08,
  withBlur = false,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [exitDirection, setExitDirection] = useState<'below' | 'above'>('below');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    setPrefersReducedMotion(media.matches);
    const handler = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    media.addEventListener?.('change', handler);
    return () => media.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }

    if (!active) {
      setIsVisible(false);
      return;
    }

    const node = ref.current;
    if (!node) return;
    const rootEl = rootRef?.current ?? null;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          setIsVisible(true);
        } else if (bidirectional) {
          const rootTop = entry.rootBounds ? entry.rootBounds.top : 0;
          const rootBottom = entry.rootBounds ? entry.rootBounds.bottom : window.innerHeight;
          const mid = (rootTop + rootBottom) / 2;
          const elementMid = entry.boundingClientRect.top + entry.boundingClientRect.height / 2;
          setExitDirection(elementMid < mid ? 'above' : 'below');
          setIsVisible(false);
        }
      },
      {
        root: rootEl,
        threshold,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [rootRef, bidirectional, active, threshold, prefersReducedMotion]);

  let hiddenTransform = `translate3d(0, ${distance}px, 0)`;
  let hiddenClipPath: string | undefined;
  let visibleClipPath: string | undefined;
  const useBlur = withBlur || variant === 'blur-focus' || variant === 'kinetic-reveal';

  switch (variant) {
    case 'fade-up':
      hiddenTransform =
        exitDirection === 'above'
          ? `translate3d(0, -${Math.round(distance * 0.9)}px, 0) scale(0.98)`
          : `translate3d(0, ${distance}px, 0) scale(0.98)`;
      break;
    case 'fade-down':
      hiddenTransform =
        exitDirection === 'below'
          ? `translate3d(0, ${Math.round(distance * 0.9)}px, 0)`
          : `translate3d(0, -${distance}px, 0)`;
      break;
    case 'fade-left':
      hiddenTransform = `translate3d(-${distance * 1.2}px, ${exitDirection === 'above' ? -12 : 12}px, 0) scale(0.975)`;
      break;
    case 'fade-right':
      hiddenTransform = `translate3d(${distance * 1.2}px, ${exitDirection === 'above' ? -12 : 12}px, 0) scale(0.975)`;
      break;
    case 'zoom-soft':
      hiddenTransform = `translate3d(0, ${exitDirection === 'above' ? -16 : 24}px, 0) scale(0.91)`;
      break;
    case 'blur-focus':
      hiddenTransform = `translate3d(0, ${exitDirection === 'above' ? -18 : 26}px, 0) scale(0.95)`;
      break;
    case 'kinetic-reveal':
      hiddenTransform = `translate3d(0, ${distance * 1.4}px, 0) scale(0.93) rotateX(12deg)`;
      break;
    case 'mask-slide':
      hiddenTransform = `translate3d(0, ${exitDirection === 'above' ? -22 : 28}px, 0)`;
      hiddenClipPath = 'inset(100% 0% 0% 0%)';
      visibleClipPath = 'inset(0% 0% 0% 0%)';
      break;
    case 'clip-curtain':
      hiddenTransform = `translate3d(0, ${exitDirection === 'above' ? -12 : 16}px, 0) scale(1.04)`;
      hiddenClipPath =
        exitDirection === 'above'
          ? 'inset(0% 0% 28% 0% round 14px)'
          : 'inset(28% 0% 0% 0% round 14px)';
      visibleClipPath = 'inset(0% 0% 0% 0% round 14px)';
      break;
    case 'line-expand':
      hiddenTransform = 'scaleX(0)';
      break;
    case 'fade':
      hiddenTransform = 'translate3d(0, 0, 0)';
      break;
  }

  // After Effects style cubic-bezier for snappy yet luxurious motion graphics feel
  const aeEasing = 'cubic-bezier(0.19, 1, 0.22, 1)';
  const effectiveDelay = isVisible ? delay : 0;
  const effectiveDuration = isVisible ? duration : 500;

  const animatedStyle: React.CSSProperties = prefersReducedMotion
    ? { ...style }
    : {
        ...style,
        opacity: isVisible ? 1 : variant === 'clip-curtain' || variant === 'mask-slide' ? 0.2 : 0,
        transform: isVisible
          ? variant === 'line-expand'
            ? 'scaleX(1)'
            : 'translate3d(0, 0, 0) scale(1) rotateX(0deg)'
          : hiddenTransform,
        filter: useBlur ? (isVisible ? 'blur(0px)' : 'blur(9px)') : undefined,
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
        transitionTimingFunction: aeEasing,
        transitionDelay: `${effectiveDelay}ms`,
        willChange: [
          'opacity',
          'transform',
          useBlur ? 'filter' : '',
          hiddenClipPath ? 'clip-path' : '',
        ]
          .filter(Boolean)
          .join(', '),
        transformOrigin: variant === 'line-expand' ? 'center center' : 'center top',
        perspective: '1000px',
      };

  return (
    <div ref={ref} className={className} style={animatedStyle}>
      {children}
    </div>
  );
};
