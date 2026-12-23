import { useMemo, useState } from 'react';
import { HEAD_TRANSITION, type Navigate } from '../hooks/useHashRoute';
import { formatCustomStat } from '../lib/format';
import { buildSeries, getPreviousStat, type DailySnapshot } from '../lib/history';
import { buildIncrease, describeComparison } from '../lib/increase';
import { buildFeaturedContext, buildPlayerDetail, FEATURED_BOARDS } from '../lib/stats';
import type { Player } from '../types';
import CategoryTabs from './CategoryTabs';
import PlayerHead from './PlayerHead';
import StatValue from './StatValue';

interface PlayerDetailProps {
  player: Player;
  players: Player[];
  history: DailySnapshot[];
  previous: DailySnapshot | null;
  navigate: Navigate;
}

export default function PlayerDetail({ player, players, history, previous, navigate }: PlayerDetailProps) {
  const detail = useMemo(() => buildPlayerDetail(player), [player]);
  const [activeCategory, setActiveCategory] = useState(detail.categories[0]?.category);
  const [query, setQuery] = useState('');

  const placings = useMemo(() => {
    const ctx = buildFeaturedContext(players);
    return FEATURED_BOARDS.map(def => {
      const value = def.getValue(player.stats, ctx);
      const rank = 1 + players.filter(p => def.getValue(p.stats, ctx) > value).length;
      return { title: def.title, value, rank, display: def.format(value) };
    });
  }, [player, players]);

  const active = detail.categories.find(c => c.category === activeCategory);
  const seriesByStat = useMemo(
    () =>
      new Map(
        active?.topEntries.map(({ stat }) => [
          stat,
          buildSeries(history, player.uuid, s => s?.[active.category]?.[stat]),
        ]),
      ),
    [history, player, active],
  );

  const comparison = describeComparison(previous);
  const q = query.trim().toLowerCase();
  const entries = active?.topEntries.filter(e => e.label.toLowerCase().includes(q)) ?? [];

  return (
    <div>
      <a
        href="#players"
        onClick={e => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          navigate({ tab: 'players' });
        }}
        className="group inline-flex items-center gap-2 py-2 text-muted transition-colors hover:text-accent"
      >
        <span aria-hidden="true" className="font-pixel transition-transform group-hover:-translate-x-1">
          ◀
        </span>
        All players
      </a>

      <header className="mt-2 flex items-center gap-5 sm:gap-7">
        <div className="shrink-0 max-sm:[&>svg]:size-20">
          <PlayerHead uuid={player.uuid} size={128} transitionName={HEAD_TRANSITION} />
        </div>
        <div className="min-w-0">
          <h2 className="font-pixel text-[27px] leading-tight break-all sm:text-[45px]">{player.name}</h2>
          <p className="mt-1 text-lg">{formatCustomStat('minecraft:play_time', player.topMetrics.play_time)} played</p>
          {player.name === player.uuid ? null : <p className="mt-1 truncate text-sm text-muted">{player.uuid}</p>}
        </div>
      </header>

      <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
        {placings.map(p => (
          <div key={p.title} className="flex flex-col border-t-2 border-border pt-3">
            <dt className="text-sm text-muted">{p.title}</dt>
            <dd className="mt-1 font-pixel text-lg whitespace-nowrap">{p.display}</dd>
            <dd className={`text-sm ${p.value && p.rank === 1 ? 'text-gold' : 'text-muted'}`}>
              {p.value ? `#${p.rank} of ${players.length}` : 'Not yet'}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-14">
        <CategoryTabs
          categories={detail.categories.map(c => ({ id: c.category, label: c.label }))}
          active={activeCategory}
          onChange={c => {
            setActiveCategory(c);
            setQuery('');
          }}
        />
        <input
          type="search"
          className="field mt-5 sm:max-w-72"
          placeholder={`Search ${active?.topEntries.length ?? 0} statistics`}
          aria-label="Search statistics"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        <ul key={activeCategory} className="appear mt-3 gap-x-12 md:columns-2">
          {entries.map(entry => {
            const format = (v: number) => formatCustomStat(entry.stat, v);
            return (
              <li
                key={entry.stat}
                className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-border py-2.5"
              >
                <span className="min-w-0 break-words">{entry.label}</span>
                <StatValue
                  value={entry.displayValue}
                  increase={buildIncrease(
                    format,
                    entry.value,
                    getPreviousStat(previous, player.uuid, activeCategory, entry.stat),
                    comparison,
                  )}
                  series={seriesByStat.get(entry.stat)}
                  format={format}
                  label={`${player.name}, ${entry.label.toLowerCase()}`}
                />
              </li>
            );
          })}
        </ul>
        {entries.length ? null : <p className="py-3 text-muted">No statistic matches.</p>}
      </div>
    </div>
  );
}
