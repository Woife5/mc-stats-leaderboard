import { useLayoutEffect, useRef, type RefObject } from 'react';
import { prefersReducedMotion } from '../lib/motion';

const TIMING: KeyframeAnimationOptions = { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };

/** Slides children marked with `data-flip="<key>"` to their new place whenever `order` changes. */
export function useFlip<T extends HTMLElement>(order: string): RefObject<T | null> {
  const container = useRef<T>(null);
  const positions = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const before = positions.current;
    const after = new Map<string, number>();
    const animate = before.size > 0 && !prefersReducedMotion();

    container.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach(el => {
      const key = el.dataset.flip!;
      after.set(key, el.offsetTop);
      if (!animate) return;
      const old = before.get(key);
      if (old === undefined) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], TIMING);
      } else if (old !== el.offsetTop) {
        el.animate([{ transform: `translateY(${old - el.offsetTop}px)` }, { transform: 'none' }], TIMING);
      }
    });
    positions.current = after;
  }, [order]);

  return container;
}
