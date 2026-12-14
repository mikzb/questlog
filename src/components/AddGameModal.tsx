import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  PenLine,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import type { AppSettings, GameEntry, GameStatus, MetadataSearchResult } from '../types/game';
import { enrichSteamDetails, searchGames } from '../services/gameApi';
import { ALL_STATUSES, STATUS_META } from '../utils/statusMeta';
import { formatDisplayDate, getTodayIso } from '../utils/timelineLayout';
import { GameCover } from './GameCover';

interface AddGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  existingGames: GameEntry[];
  onAddGame: (game: Omit<GameEntry, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onOpenSettings: () => void;
}

export function AddGameModal({
  isOpen,
  onClose,
  settings,
  existingGames,
  onAddGame,
  onOpenSettings,
}: AddGameModalProps) {
  const [tab, setTab] = useState<'search' | 'manual'>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MetadataSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [targetStatus, setTargetStatus] = useState<GameStatus>('backlog');

  // Manual form state
  const [manualTitle, setManualTitle] = useState('');
  const [manualStatus, setManualStatus] = useState<GameStatus>('backlog');
  const [manualRelease, setManualRelease] = useState('');
  const [manualCompletion, setManualCompletion] = useState('');
  const [manualPlatforms, setManualPlatforms] = useState('PC');
  const [manualGenres, setManualGenres] = useState('');
  const [manualDeveloper, setManualDeveloper] = useState('');
  const [manualCover, setManualCover] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const existingExternalIds = useMemo(() => {
    const set = new Set<string>();
    for (const g of existingGames) {
      if (g.externalId) set.add(g.externalId);
    }
    return set;
  }, [existingGames]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || tab !== 'search') return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const items = await searchGames(trimmed, settings, controller.signal);
        if (controller.signal.aborted) return;
        setResults(items);
        setLoading(false);

        // Background enrich top 6 Steam items for release date & genres
        if (settings.provider === 'steam' && items.length > 0) {
          const topItems = items.slice(0, 6);
          void Promise.all(
            topItems.map(async (item) => {
              const enriched = await enrichSteamDetails(item, controller.signal);
              if (controller.signal.aborted) return;
              setResults((prev) =>
                prev.map((r) => (r.externalId === enriched.externalId ? enriched : r))
              );
            })
          );
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setLoading(false);
        setResults([]);
        setError(err instanceof Error ? err.message : 'Failed to search games.');
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, settings, isOpen, tab]);

  if (!isOpen) return null;

  const handleAddSearchResult = async (item: MetadataSearchResult) => {
    setAddingId(item.externalId);
    try {
      let finalItem = item;
      if (item.source === 'steam' && (!item.releaseDate || item.genres.length === 0)) {
        finalItem = await enrichSteamDetails(item);
      }

      await onAddGame({
        title: finalItem.title,
        status: targetStatus,
        coverUrl: finalItem.coverUrl,
        bannerUrl: finalItem.bannerUrl,
        releaseDate: finalItem.releaseDate,
        completionDate: targetStatus === 'completed' ? getTodayIso() : undefined,
        platforms: finalItem.platforms,
        genres: finalItem.genres,
        developer: finalItem.developer,
        metacritic: finalItem.metacritic,
        notes: '',
        source: finalItem.source,
        externalId: finalItem.externalId,
      });
    } finally {
      setAddingId(null);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    setManualSubmitting(true);
    try {
      await onAddGame({
        title: manualTitle.trim(),
        status: manualStatus,
        coverUrl: manualCover.trim(),
        releaseDate: manualRelease || undefined,
        completionDate:
          manualCompletion || (manualStatus === 'completed' ? getTodayIso() : undefined),
        platforms: manualPlatforms
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        genres: manualGenres
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        developer: manualDeveloper.trim() || undefined,
        notes: manualNotes.trim(),
        source: 'manual',
      });
      setManualTitle('');
      setManualRelease('');
      setManualCompletion('');
      setManualGenres('');
      setManualDeveloper('');
      setManualCover('');
      setManualNotes('');
      onClose();
    } finally {
      setManualSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add Game"
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl shadow-black/70"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-white">Add Game</h2>
            <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab('search')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                  tab === 'search'
                    ? 'bg-indigo-500/20 text-indigo-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                Search API
              </button>
              <button
                type="button"
                onClick={() => setTab('manual')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition ${
                  tab === 'manual'
                    ? 'bg-indigo-500/20 text-indigo-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Manual Entry
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {tab === 'search' ? (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Search Input & Target Status */}
            <div className="space-y-3 border-b border-slate-800/80 bg-slate-950/40 px-5 py-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    settings.provider === 'rawg'
                      ? 'Search 500,000+ games via RAWG (e.g. Zelda, Elden Ring, Mario)...'
                      : 'Search Steam games (e.g. Hades, Silksong, Baldur\'s Gate 3)...'
                  }
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
                {loading ? (
                  <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-indigo-400" />
                ) : query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Add directly as:</span>
                  <div className="flex items-center gap-1">
                    {ALL_STATUSES.map((st) => {
                      const meta = STATUS_META[st];
                      const active = targetStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setTargetStatus(st)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? meta.badgeClass
                              : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-indigo-300"
                >
                  <Settings className="h-3 w-3" />
                  Provider: <span className="font-semibold text-slate-200">{settings.provider.toUpperCase()}</span>
                </button>
              </div>
            </div>

            {/* Results List */}
            <div className="min-h-[260px] flex-1 overflow-y-auto p-4">
              {error ? (
                <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <div>
                    <p className="font-medium">{error}</p>
                    <p className="mt-1 text-xs text-rose-300/80">
                      You can also switch to the Manual Entry tab to add any game offline.
                    </p>
                  </div>
                </div>
              ) : !query.trim() ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Search className="mb-3 h-8 w-8 text-slate-700" />
                  <p className="text-sm font-medium text-slate-300">Type a game title to search</p>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    {settings.provider === 'steam'
                      ? 'Using Steam Storefront API (zero setup). Want Nintendo, PlayStation, or retro titles? Paste a free RAWG key in Settings.'
                      : 'Searching the RAWG Video Games Database across all platforms.'}
                  </p>
                </div>
              ) : !loading && results.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  No matches found for &ldquo;{query}&rdquo;. Try another title or use Manual Entry.
                </div>
              ) : (
                <ul className="space-y-2">
                  {results.map((item) => {
                    const alreadyAdded = existingExternalIds.has(item.externalId);
                    const isAdding = addingId === item.externalId;
                    return (
                      <li
                        key={item.externalId}
                        className="flex items-center gap-3.5 rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5 transition hover:border-slate-700 hover:bg-slate-950"
                      >
                        <GameCover
                          title={item.title}
                          coverUrl={item.coverUrl}
                          bannerUrl={item.bannerUrl}
                          preferBanner
                          className="h-14 w-24 shrink-0 rounded-lg border border-slate-800"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="truncate text-sm font-semibold text-white">
                              {item.title}
                            </h3>
                            {item.metacritic ? (
                              <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                                {item.metacritic}
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-400">
                            <span>
                              {item.releaseDate ? formatDisplayDate(item.releaseDate) : 'Fetching release date...'}
                            </span>
                            {item.developer ? <span>· {item.developer}</span> : null}
                            {item.platforms.length > 0 ? (
                              <span className="text-slate-500">· {item.platforms.slice(0, 3).join(', ')}</span>
                            ) : null}
                          </div>

                          {item.genres.length > 0 ? (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {item.genres.slice(0, 3).map((g) => (
                                <span
                                  key={g}
                                  className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-300"
                                >
                                  {g}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          disabled={alreadyAdded || isAdding}
                          onClick={() => handleAddSearchResult(item)}
                          className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                            alreadyAdded
                              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-60'
                          }`}
                        >
                          {alreadyAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              In Library
                            </>
                          ) : isAdding ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Adding...
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              Add
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-4 overflow-y-auto p-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Game Title *
              </label>
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="e.g. The Legend of Zelda: Tears of the Kingdom"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Status</label>
                <select
                  value={manualStatus}
                  onChange={(e) => setManualStatus(e.target.value as GameStatus)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="backlog">Backlog</option>
                  <option value="playing">Playing</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Release Date
                </label>
                <input
                  type="date"
                  value={manualRelease}
                  onChange={(e) => setManualRelease(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Completion Date
                </label>
                <input
                  type="date"
                  value={manualCompletion}
                  onChange={(e) => setManualCompletion(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Platforms (comma-separated)
                </label>
                <input
                  type="text"
                  value={manualPlatforms}
                  onChange={(e) => setManualPlatforms(e.target.value)}
                  placeholder="Nintendo Switch, PC, PS5"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Genres (comma-separated)
                </label>
                <input
                  type="text"
                  value={manualGenres}
                  onChange={(e) => setManualGenres(e.target.value)}
                  placeholder="Action, Adventure, RPG"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Developer
                </label>
                <input
                  type="text"
                  value={manualDeveloper}
                  onChange={(e) => setManualDeveloper(e.target.value)}
                  placeholder="Nintendo EPD"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Cover Image URL (optional)
                </label>
                <input
                  type="url"
                  value={manualCover}
                  onChange={(e) => setManualCover(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Notes</label>
              <textarea
                rows={3}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="Thoughts, build ideas, where you left off..."
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={manualSubmitting}
                className="flex items-center gap-1.5 rounded-xl bg-indigo-500 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Save Game
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
