import { useMemo } from 'react';
import { routeToHash, type Navigate } from '../hooks/useHashRoute';
import { buildSeries, type DailySnapshot } from '../lib/history';
import { buildIncrease, describeComparison } from '../lib/increase';
import { BOARD_GROUPS, buildFeaturedContext, FEATURED_BOARDS, type FeaturedBoardDef, type FeaturedContext } from '../lib/stats';
import type { Board, LeaderboardRow, Player } from '../types';
import BlockBar from './BlockBar';
import PlayerHead from './PlayerHead';
import PlayerLink from './PlayerLink';
import StatValue from './StatValue';

const VISIBLE_ROWS = 5;

interface SharedProps {
  history: DailySnapshot[];
  previous: DailySnapshot | null;
  navigate: Navigate;
}

export default function FeaturedBoards({
  boards,
  players,
  ...shared
}: SharedProps & { boards: Board[]; players: Player[] }) {
  const ctx = useMemo(() => buildFeaturedContext(players), [players]);

  return (
    <div className="flex flex-col gap-14">
      {BOARD_GROUPS.map(group => {
        const defs = FEATURED_BOARDS.filter(def => def.group === group);
        return (
          <section key={group}>
            <h2 className="mb-5 font-pixel text-[27px] leading-none">{group}</h2>
            <div
              className={`grid gap-x-10 gap-y-10 sm:grid-cols-2 ${defs.length === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'}`}
            >
              {defs.map(def => (
                <FeaturedBoard
                  key={def.title}
                  def={def}
                  rows={boards.find(b => b.title === def.title)?.rows.slice(0, VISIBLE_ROWS) ?? []}
                  ctx={ctx}
                  {...shared}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function FeaturedBoard({
  def,
  rows,
  ctx,
  history,
  previous,
  navigate,
}: SharedProps & { def: FeaturedBoardDef; rows: LeaderboardRow[]; ctx: FeaturedContext }) {
  const comparison = describeComparison(previous);
  const seriesByUuid = useMemo(
    () => new Map(rows.map(row => [row.uuid, buildSeries(history, row.uuid, s => (s ? def.getValue(s, ctx) : undefined))])),
    [rows, history, def, ctx],
  );

  const statValue = (row: LeaderboardRow, className?: string) => {
    const before = previous?.players[row.uuid];
    return (
      <StatValue
        value={def.format(row.value)}
        increase={buildIncrease(def.format, row.value, before && def.getValue(before.stats, ctx), comparison)}
        series={seriesByUuid.get(row.uuid)}
        format={def.format}
        label={`${row.name}, ${def.title.toLowerCase()}`}
        className={className}
      />
    );
  };

  const [leader, ...others] = rows;
  const ranking = def.statId ? ({ tab: 'rankings', category: 'minecraft:custom', stat: def.statId } as const) : null;

  return (
    <article className="min-w-0">
      <header className="flex items-baseline justify-between gap-3 border-t-2 border-border pt-3 pb-4">
        <h3 className="font-semibold">{def.title}</h3>
        {ranking ? (
          <a
            href={routeToHash(ranking)}
            onClick={e => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              navigate(ranking);
            }}
            className="text-sm text-muted transition-colors hover:text-accent"
          >
            Full ranking<span className="sr-only"> for {def.title}</span>
          </a>
        ) : null}
      </header>

      {leader ? (
        <ol>
          <li data-row className="group relative mb-3 flex items-center gap-4">
            <PlayerHead uuid={leader.uuid} size={64} />
            <div className="min-w-0">
              <PlayerLink uuid={leader.uuid} navigate={navigate} className="block truncate text-gold group-hover:text-accent">
                {leader.name}
              </PlayerLink>
              {statValue(leader, 'max-w-full flex-row-reverse flex-wrap justify-end font-pixel text-[27px] leading-tight')}
            </div>
          </li>
          {others.map((row, i) => (
            <li key={row.uuid} data-row className="group relative py-2">
              <div className="mb-1.5 flex items-center gap-2.5 text-[15px]">
                <span className="w-3 text-muted">{i + 2}</span>
                <PlayerHead uuid={row.uuid} size={24} />
                <PlayerLink uuid={row.uuid} navigate={navigate} className="min-w-0 flex-1 truncate group-hover:text-accent">
                  {row.name}
                </PlayerLink>
                {statValue(row)}
              </div>
              <BlockBar share={row.value / leader.value} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-muted">Nobody yet.</p>
      )}
    </article>
  );
}
