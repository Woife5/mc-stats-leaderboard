import FeaturedBoards from './components/FeaturedBoards';
import { HistoryPopoverProvider } from './components/HistoryPopover';
import PlayerDetail from './components/PlayerDetail';
import PlayersList from './components/PlayersList';
import Rankings from './components/Rankings';
import { useHashRoute, type Tab } from './hooks/useHashRoute';
import { useStatHistory } from './hooks/useStatHistory';
import { useStats } from './hooks/useStats';
import { formatDateKey } from './lib/format';

const TABS: { id: Tab; label: string }[] = [
  { id: 'highlights', label: 'Highlights' },
  { id: 'rankings', label: 'Rankings' },
  { id: 'players', label: 'Players' },
];

export default function App() {
  const { players, categories, statsByCategory, featured, playerCount, loading, error } = useStats();
  const [route, navigate] = useHashRoute();
  const hasData = !loading && !error && playerCount > 0;
  const { history, previous } = useStatHistory(players, hasData);
  const selectedPlayer = players.find(p => p.uuid === route.uuid);
  const shared = { players, history, previous, navigate };

  return (
    <>
      <div className="sticky top-0 z-20" style={{ viewTransitionName: 'site-header' }}>
        <header className="bg-accent text-bg">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-10 px-4 sm:px-8">
            <h1 className="font-pixel text-lg max-sm:pt-3">Leaderboard</h1>
            <nav aria-label="Sections" className="-mx-3 flex max-sm:w-full">
              {TABS.map(tab => {
                const active = route.tab === tab.id;
                return (
                  <a
                    key={tab.id}
                    href={`#${tab.id}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={e => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      navigate({ tab: tab.id });
                    }}
                    className="relative flex min-h-12 items-center px-3 font-semibold outline-bg -outline-offset-4 sm:min-h-14"
                  >
                    {tab.label}
                    {active ? (
                      <span
                        className="absolute inset-x-3 bottom-1.5 h-1 bg-bg sm:bottom-2.5"
                        style={{ viewTransitionName: 'nav-marker' }}
                      />
                    ) : null}
                  </a>
                );
              })}
            </nav>
          </div>
        </header>
        <div className="grass-edge" aria-hidden="true" />
      </div>

      <main className="mx-auto max-w-[1280px] px-4 pt-8 pb-20 sm:px-8 sm:pt-10">
        {error && <p className="text-danger">{error}</p>}

        {loading && (
          <div role="status" className="flex flex-col items-center gap-5 pt-32 text-muted">
            <div className="flex gap-2" aria-hidden="true">
              {[0, 1, 2].map(i => (
                <span key={i} className="loading-block size-4 bg-accent" style={{ animationDelay: `${i * 120}ms` }} />
              ))}
            </div>
            Loading stats
          </div>
        )}

        {!loading && !error && playerCount === 0 && (
          <p className="text-muted">
            No stats found. Bind-mount the server's world stats directory at /public/stats to fill this page.
          </p>
        )}

        {hasData && (
          <HistoryPopoverProvider key={`${route.tab}/${route.uuid ?? ''}`}>
            {route.tab === 'highlights' && <FeaturedBoards boards={featured} {...shared} />}
            {route.tab === 'rankings' && (
              <Rankings
                categories={categories}
                statsByCategory={statsByCategory}
                category={route.category}
                stat={route.stat}
                {...shared}
              />
            )}
            {route.tab === 'players' &&
              (selectedPlayer ? (
                <PlayerDetail player={selectedPlayer} {...shared} />
              ) : (
                <>
                  {route.uuid ? <p className="mx-auto mb-6 max-w-3xl text-muted sm:px-3">That player has no stats here.</p> : null}
                  <PlayersList {...shared} />
                </>
              ))}
            {previous ? (
              <p
                className={`mt-14 text-sm text-muted ${route.tab === 'players' && !selectedPlayer ? 'mx-auto max-w-3xl sm:px-3' : ''}`}
              >
                Green numbers show the increase since {formatDateKey(previous.date)}, your last visit on an earlier day.
              </p>
            ) : null}
          </HistoryPopoverProvider>
        )}
      </main>
    </>
  );
}
