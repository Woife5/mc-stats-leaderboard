import { useEffect, useMemo, useRef, useState } from 'react';
import { useFlip } from '../hooks/useFlip';
import type { Navigate } from '../hooks/useHashRoute';
import { formatCustomStat, humanize } from '../lib/format';
import { buildSeries, getPreviousStat, type DailySnapshot } from '../lib/history';
import { buildIncrease, describeComparison } from '../lib/increase';
import { buildLeaderboardRows } from '../lib/stats';
import type { Category, Player, StatsByCategory } from '../types';
import CategoryTabs from './CategoryTabs';
import RankRow from './RankRow';

interface RankingsProps {
  players: Player[];
  categories: Category[];
  statsByCategory: StatsByCategory;
  category?: string;
  stat?: string;
  history: DailySnapshot[];
  previous: DailySnapshot | null;
  navigate: Navigate;
}

export default function Rankings({ players, categories, statsByCategory, history, previous, navigate, ...selected }: RankingsProps) {
  const category = selected.category && statsByCategory[selected.category] ? selected.category : categories[0]?.id;
  const stats = useMemo(
    () => [...(statsByCategory[category] ?? [])].sort((a, b) => humanize(a).localeCompare(humanize(b))),
    [statsByCategory, category],
  );
  const defaultStat = useMemo(() => {
    if (statsByCategory[category]?.has('minecraft:play_time')) return 'minecraft:play_time';
    const total = (id: string) => players.reduce((sum, p) => sum + (p.stats[category]?.[id] ?? 0), 0);
    return stats.reduce((best, id) => (total(id) > total(best) ? id : best), stats[0] ?? '');
  }, [players, statsByCategory, stats, category]);
  const stat = selected.stat && stats.includes(selected.stat) ? selected.stat : defaultStat;

  const rows = useMemo(() => buildLeaderboardRows(players, category, stat), [players, category, stat]);
  const seriesByUuid = useMemo(
    () => new Map(rows.map(row => [row.uuid, buildSeries(history, row.uuid, s => s?.[category]?.[stat])])),
    [history, rows, category, stat],
  );
  const listRef = useFlip<HTMLOListElement>(rows.map(r => r.uuid).join());

  const comparison = describeComparison(previous);
  const format = (v: number) => formatCustomStat(stat, v);
  const selectStat = (next: string) => navigate({ tab: 'rankings', category, stat: next });

  return (
    <div>
      <CategoryTabs categories={categories} active={category} onChange={c => navigate({ tab: 'rankings', category: c })} />

      <div className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <label className="lg:hidden">
          <span className="mb-1.5 block text-sm text-muted">Statistic</span>
          <select className="field" value={stat} onChange={e => selectStat(e.target.value)}>
            {stats.map(s => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </select>
        </label>
        <StatPicker key={category} stats={stats} active={stat} onSelect={selectStat} />

        <section className="min-w-0">
          <header key={`${category}/${stat}`} className="appear mb-3 sm:px-3">
            <h2 className="font-pixel text-[27px] leading-tight break-words">{humanize(stat)}</h2>
            <p className="mt-1 text-muted">
              {rows.length} of {players.length} players
            </p>
          </header>
          <ol ref={listRef} className="relative">
            {rows.map((row, i) => (
              <RankRow
                key={row.uuid}
                rank={i + 1}
                uuid={row.uuid}
                name={row.name}
                value={format(row.value)}
                share={row.value / rows[0].value}
                increase={buildIncrease(format, row.value, getPreviousStat(previous, row.uuid, category, stat), comparison)}
                series={seriesByUuid.get(row.uuid)}
                format={format}
                label={`${row.name}, ${humanize(stat).toLowerCase()}`}
                navigate={navigate}
              />
            ))}
          </ol>
          {rows.length ? null : <p className="py-3 text-muted sm:px-3">Nobody has this statistic yet.</p>}
        </section>
      </div>
    </div>
  );
}

function StatPicker({ stats, active, onSelect }: { stats: string[]; active: string; onSelect: (stat: string) => void }) {
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const q = query.trim().toLowerCase();
  const matches = stats.filter(s => humanize(s).toLowerCase().includes(q));

  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (list && current) list.scrollTop = current.offsetTop - list.clientHeight / 2;
  }, []);

  return (
    <div className="appear sticky top-24 hidden max-h-[calc(100dvh-8rem)] flex-col self-start lg:flex">
      <input
        type="search"
        className="field shrink-0"
        placeholder={`Search ${stats.length} statistics`}
        aria-label="Search statistics"
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <ul ref={listRef} className="thin-scroll relative mt-2 min-h-0 overflow-y-auto">
        {matches.map(s => (
          <li key={s}>
            <button
              type="button"
              aria-pressed={s === active}
              onClick={() => onSelect(s)}
              className="w-full cursor-pointer px-3 py-1.5 text-left text-muted transition-colors -outline-offset-2 hover:bg-panel hover:text-text aria-pressed:bg-accent aria-pressed:text-bg"
            >
              {humanize(s)}
            </button>
          </li>
        ))}
      </ul>
      {matches.length ? null : <p className="px-3 text-muted">No statistic matches.</p>}
    </div>
  );
}
