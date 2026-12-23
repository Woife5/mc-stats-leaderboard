import type { Navigate } from '../hooks/useHashRoute';
import type { SeriesPoint } from '../lib/history';
import type { IncreaseDetails } from '../types';
import BlockBar from './BlockBar';
import PlayerHead from './PlayerHead';
import PlayerLink from './PlayerLink';
import StatValue from './StatValue';

interface RankRowProps {
  rank?: number;
  uuid: string;
  name: string;
  value: string;
  /** Value relative to the leader, 0 to 1. */
  share: number;
  increase?: IncreaseDetails;
  series?: SeriesPoint[];
  format: (value: number) => string;
  label: string;
  navigate: Navigate;
}

export default function RankRow({ rank, uuid, name, share, navigate, ...stat }: RankRowProps) {
  const leader = rank === 1;
  return (
    <li
      data-row
      data-flip={uuid}
      className="group relative flex items-center gap-3 border-b border-border py-3 transition-colors hover:bg-panel sm:gap-4 sm:px-3"
    >
      {rank !== undefined ? (
        <span className={`w-6 shrink-0 text-right font-pixel text-lg ${leader ? 'text-gold' : 'text-muted'}`}>{rank}</span>
      ) : null}
      <PlayerHead uuid={uuid} size={40} />
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <PlayerLink uuid={uuid} navigate={navigate} className="min-w-0 truncate font-semibold group-hover:text-accent">
            {name}
          </PlayerLink>
          <StatValue {...stat} className="max-sm:flex-col-reverse max-sm:items-end" />
        </div>
        <BlockBar share={share} leader={leader} />
      </div>
    </li>
  );
}
