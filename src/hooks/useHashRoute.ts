// Tiny hash router so every view survives reloads, can be shared as a link, and
// works with the browser / phone back gesture. Page changes run inside a view
// transition where the browser supports it.

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from '../lib/motion';

export type Tab = 'highlights' | 'rankings' | 'players';

export interface Route {
  tab: Tab;
  /** Selected player, on the players tab. */
  uuid?: string;
  /** Selected statistic, on the rankings tab. */
  category?: string;
  stat?: string;
}

type HeadElement = HTMLElement | SVGElement;

export type Navigate = (route: Route, head?: HeadElement | null) => void;

const TABS: Tab[] = ['highlights', 'rankings', 'players'];

/** Shared by the clicked row's head and the player page's head, so one morphs into the other. */
export const HEAD_TRANSITION = 'player-head';

function decode(part: string | undefined): string | undefined {
  if (!part) return undefined;
  try {
    return decodeURIComponent(part);
  } catch {
    return undefined;
  }
}

function parse(hash: string): Route {
  const [tab, first, second] = hash.replace(/^#\/?/, '').split('/');
  if (tab === 'players') return { tab, uuid: decode(first) };
  if (tab === 'rankings') return { tab, category: decode(first), stat: decode(second) };
  return { tab: TABS.includes(tab as Tab) ? (tab as Tab) : 'highlights' };
}

export function routeToHash({ tab, uuid, category, stat }: Route): string {
  const parts = tab === 'players' ? [uuid] : tab === 'rankings' && category ? [category, stat] : [];
  return `#${[tab, ...parts.filter((p): p is string => !!p).map(encodeURIComponent)].join('/')}`;
}

const isSamePage = (a: Route, b: Route) => a.tab === b.tab && a.uuid === b.uuid;

export function useHashRoute(): [Route, Navigate] {
  const [route, setRoute] = useState(() => parse(window.location.hash));
  const current = useRef(route);
  const scrollPositions = useRef(new Map<string, number>());

  const show = useCallback((next: Route, scrollTo: number, head?: HeadElement | null) => {
    const from = current.current;
    current.current = next;

    if (isSamePage(from, next)) {
      setRoute(next);
      return;
    }

    const apply = () => {
      flushSync(() => setRoute(next));
      window.scrollTo({ top: scrollTo, behavior: 'instant' });
    };

    if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
      apply();
      return;
    }

    let returningHead: HeadElement | undefined;
    if (head) head.style.viewTransitionName = HEAD_TRANSITION;

    const transition = document.startViewTransition(() => {
      if (head) head.style.viewTransitionName = '';
      apply();
      if (from.uuid && !next.uuid) {
        returningHead = [...document.querySelectorAll<SVGElement>(`[data-head="${CSS.escape(from.uuid)}"]`)].find(el => {
          const { top, bottom } = el.getBoundingClientRect();
          return bottom > 0 && top < window.innerHeight;
        });
        if (returningHead) returningHead.style.viewTransitionName = HEAD_TRANSITION;
      }
    });
    // Rejects when a newer navigation interrupts this one, which is fine.
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
      if (returningHead) returningHead.style.viewTransitionName = '';
    });
  }, []);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const rememberScroll = () => scrollPositions.current.set(routeToHash(current.current), window.scrollY);
    const onPopState = () => {
      const next = parse(window.location.hash);
      show(next, scrollPositions.current.get(routeToHash(next)) ?? 0);
    };
    window.addEventListener('scroll', rememberScroll, { passive: true });
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('scroll', rememberScroll);
      window.removeEventListener('popstate', onPopState);
    };
  }, [show]);

  const navigate = useCallback<Navigate>(
    (next, head) => {
      const hash = routeToHash(next);
      if (hash === routeToHash(current.current)) return;
      // Picking another statistic replaces the entry, so "back" leaves the page.
      if (isSamePage(current.current, next)) window.history.replaceState(null, '', hash);
      else window.history.pushState(null, '', hash);
      show(next, 0, head);
    },
    [show],
  );

  return [route, navigate];
}
