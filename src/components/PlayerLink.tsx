import type { ReactNode } from 'react';
import { routeToHash, type Navigate } from '../hooks/useHashRoute';

/** Link to a player's page. The head next to it (inside the same `data-row`) flies to the new page. */
export default function PlayerLink({
  uuid,
  navigate,
  className = '',
  children,
}: {
  uuid: string;
  navigate: Navigate;
  className?: string;
  children: ReactNode;
}) {
  const route = { tab: 'players', uuid } as const;
  return (
    <a
      href={routeToHash(route)}
      onClick={e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(route, e.currentTarget.closest('[data-row]')?.querySelector<SVGElement>('[data-head]'));
      }}
      className={`transition-colors after:absolute after:inset-0 ${className}`}
    >
      {children}
    </a>
  );
}
