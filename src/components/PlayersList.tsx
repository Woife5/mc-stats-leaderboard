import { useMemo, useState } from 'react';
import { useFlip } from '../hooks/useFlip';
import type { Navigate } from '../hooks/useHashRoute';
import { formatCustomStat } from '../lib/format';
import { buildSeries, getPreviousStat, type DailySnapshot } from '../lib/history';
import { buildIncrease, describeComparison } from '../lib/increase';
import type { Player } from '../types';
import RankRow from './RankRow';

interface PlayersListProps {
  players: Player[];
  history: DailySnapshot[];
  previous: DailySnapshot | null;
  navigate: Navigate;
}

const formatPlayTime = (v: number) => formatCustomStat('minecraft:play_time', v);

export default function PlayersList({ players, history, previous, navigate }: PlayersListProps) {
  const [query, setQuery] = useState('');
  const comparison = describeComparison(previous);

  const sorted = useMemo(() => [...players].sort((a, b) => b.topMetrics.play_time - a.topMetrics.play_time), [players]);
  const q = query.trim().toLowerCase();
  const matches = sorted.filter(p => p.name.toLowerCase().includes(q) || p.uuid.toLowerCase().includes(q));
  const longest = sorted[0]?.topMetrics.play_time || 1;
  const listRef = useFlip<HTMLUListElement>(matches.map(p => p.uuid).join());

  const seriesByUuid = useMemo(
    () =>
      new Map(
        players.map(p => [p.uuid, buildSeries(history, p.uuid, s => s?.['minecraft:custom']?.['minecraft:play_time'])]),
      ),
    [players, history],
  );

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-4 sm:px-3">
        <div>
          <h2 className="font-pixel text-[27px] leading-tight">Players</h2>
          <p className="mt-1 text-muted">By time played</p>
        </div>
        <input
          type="search"
          className="field sm:max-w-64"
          placeholder="Search players"
          aria-label="Search players"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </header>
      <ul ref={listRef} className="relative">
        {matches.map(p => (
          <RankRow
            key={p.uuid}
            uuid={p.uuid}
            name={p.name}
            value={formatPlayTime(p.topMetrics.play_time)}
            share={p.topMetrics.play_time / longest}
            increase={buildIncrease(
              formatPlayTime,
              p.topMetrics.play_time,
              getPreviousStat(previous, p.uuid, 'minecraft:custom', 'minecraft:play_time'),
              comparison,
            )}
            series={seriesByUuid.get(p.uuid)}
            format={formatPlayTime}
            label={`${p.name}, play time`}
            navigate={navigate}
          />
        ))}
      </ul>
      {matches.length ? null : <p className="py-3 text-muted sm:px-3">No players match your search.</p>}
    </div>
  );
}
