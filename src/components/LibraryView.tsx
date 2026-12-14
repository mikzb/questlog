import { useMemo, useState } from 'react';
import { ArrowUpDown, Plus, Search, Sparkles, X } from 'lucide-react';
import type { GameEntry, GameStatus } from '../types/game';
import { ALL_STATUSES, STATUS_META } from '../utils/statusMeta';
import { GameCard } from './GameCard';

type SortOption = 'recent' | 'release-desc' | 'release-asc' | 'completion-desc' | 'rating-desc' | 'title-asc';

interface LibraryViewProps {
  games: GameEntry[];
  onSelectGame: (game: GameEntry) => void;
  onChangeStatus: (game: GameEntry, status: GameStatus) => void;
  onOpenAdd: () => void;
  onLoadSamples: () => void;
}

export function LibraryView({
  games,
  onSelectGame,
  onChangeStatus,
  onOpenAdd,
  onLoadSamples,
}: LibraryViewProps) {
  const [statusFilter, setStatusFilter] = useState<GameStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

  const counts = useMemo(
    () => ({
      all: games.length,
      backlog: games.filter((g) => g.status === 'backlog').length,
      playing: games.filter((g) => g.status === 'playing').length,
      completed: games.filter((g) => g.status === 'completed').length,
    }),
    [games]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = games.filter((g) => {
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        (g.developer ?? '').toLowerCase().includes(q) ||
        g.genres.some((genre) => genre.toLowerCase().includes(q)) ||
        g.platforms.some((p) => p.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'release-desc':
          return (b.releaseDate ?? '').localeCompare(a.releaseDate ?? '');
        case 'release-asc':
          return (a.releaseDate ?? '9999').localeCompare(b.releaseDate ?? '9999');
        case 'completion-desc':
          return (b.completionDate ?? '').localeCompare(a.completionDate ?? '');
        case 'rating-desc':
          return (b.rating ?? 0) - (a.rating ?? 0) || (b.metacritic ?? 0) - (a.metacritic ?? 0);
        case 'title-asc':
          return a.title.localeCompare(b.title);
        case 'recent':
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
    return sorted;
  }, [games, statusFilter, query, sortBy]);

  if (games.length === 0) {
    return (
      <section className="mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-lg shadow-indigo-500/10">
          <Sparkles className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Start Your Gaming Backlog</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Search games directly from the Steam Storefront API (no API key required) or connect a free RAWG key in
          Settings. Everything stays stored locally in your browser.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenAdd}
            className="flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400"
          >
            <Plus className="h-4 w-4" />
            Search & Add First Game
          </button>
          <button
            type="button"
            onClick={onLoadSamples}
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            Load 12 Sample Games
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Controls Bar */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === 'all'
                ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <span>All</span>
            <span className="rounded-md bg-slate-950/60 px-1.5 py-0.5 font-mono text-[11px]">
              {counts.all}
            </span>
          </button>

          {ALL_STATUSES.map((st) => {
            const meta = STATUS_META[st];
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? meta.badgeClass
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                <span>{meta.label}</span>
                <span className="rounded-md bg-slate-950/60 px-1.5 py-0.5 font-mono text-[11px]">
                  {counts[st]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Sort */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter title, genre, platform..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2 pl-9 pr-8 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                aria-label="Clear filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <label className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-500" />
            <select
              aria-label="Sort games"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-xl border border-slate-800 bg-slate-900/90 py-2 pl-8 pr-3 text-xs font-medium text-slate-200 focus:border-indigo-500/60 focus:outline-none"
            >
              <option value="recent">Recently Added</option>
              <option value="release-desc">Release Date (Newest)</option>
              <option value="release-asc">Release Date (Oldest)</option>
              <option value="completion-desc">Completion Date (Newest)</option>
              <option value="rating-desc">Highest Rated</option>
              <option value="title-asc">Title (A–Z)</option>
            </select>
          </label>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
          <p className="text-sm font-medium text-slate-300">No games match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
            }}
            className="mt-3 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              onSelect={onSelectGame}
              onChangeStatus={onChangeStatus}
            />
          ))}
        </div>
      )}
    </section>
  );
}
