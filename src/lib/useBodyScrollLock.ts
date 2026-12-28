import { useEffect } from 'react';

let lockCount = 0;
let previousBodyOverflow = '';

/**
 * Reference-counted scroll lock for modals and full-screen overlays.
 * Prevents background scroll chaining/stuck gestures on mobile browsers
 * while guaranteeing clean restoration even when overlays overlap.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return;

    if (lockCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    lockCount += 1;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [locked]);
}
