import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Save, Star, Trash2, X } from 'lucide-react';
import type { GameEntry, GameStatus } from '../types/game';
import { ALL_STATUSES, STATUS_META } from '../utils/statusMeta';
import { getTodayIso } from '../utils/timelineLayout';
import { GameCover } from './GameCover';

interface GameDetailDrawerProps {
  game: GameEntry | null;
  onClose: () => void;
  onSave: (id: string, changes: Partial<Omit<GameEntry, 'id' | 'createdAt'>>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function GameDetailDrawer({ game, onClose, onSave, onDelete }: GameDetailDrawerProps) {
  const [status, setStatus] = useState<GameStatus>('backlog');
  const [releaseDate, setReleaseDate] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [rating, setRating] = useState<number | undefined>(undefined);
  const [playtimeHours, setPlaytimeHours] = useState('');
  const [platformsText, setPlatformsText] = useState('');
  const [genresText, setGenresText] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!game) return;
    setStatus(game.status);
    setReleaseDate(game.releaseDate ?? '');
    setCompletionDate(game.completionDate ?? '');
    setRating(game.rating);
    setPlaytimeHours(game.playtimeHours !== undefined ? String(game.playtimeHours) : '');
    setPlatformsText(game.platforms.join(', '));
    setGenresText(game.genres.join(', '));
    setNotes(game.notes);
    setConfirmDelete(false);
  }, [game]);

  useEffect(() => {
    if (!game) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game, onClose]);

  if (!game) return null;

  const handleStatusChange = (nextStatus: GameStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'completed' && !completionDate) {
      setCompletionDate(getTodayIso());
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedPlaytime = playtimeHours.trim() ? Number(playtimeHours) : undefined;
      await onSave(game.id, {
        status,
        releaseDate: releaseDate || undefined,
        completionDate: completionDate || undefined,
        rating,
        playtimeHours:
          parsedPlaytime !== undefined && Number.isFinite(parsedPlaytime)
            ? Math.max(0, parsedPlaytime)
            : undefined,
        platforms: platformsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        genres: genresText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        notes,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    await onDelete(game.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={game.title}
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 shadow-2xl"
      >
        {/* Banner Header */}
        <div className="relative h-44 shrink-0 overflow-hidden bg-slate-950">
          <GameCover
            title={game.title}
            coverUrl={game.coverUrl}
            bannerUrl={game.bannerUrl}
            preferBanner
            className="h-full w-full opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-slate-950/30" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="absolute right-4 top-4 rounded-xl border border-white/10 bg-slate-950/75 p-2 text-slate-300 backdrop-blur-md transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-white drop-shadow">{game.title}</h2>
              <p className="mt-0.5 text-xs text-slate-300">
                {game.developer ?? 'Independent'} · Source:{' '}
                <span className="uppercase">{game.source}</span>
              </p>
            </div>
            {game.metacritic ? (
              <span className="shrink-0 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2 py-1 font-mono text-xs font-bold text-emerald-300">
                MC {game.metacritic}
              </span>
            ) : null}
          </div>
        </div>

        {/* Editable Form */}
        <form onSubmit={handleSave} className="flex flex-1 flex-col justify-between overflow-y-auto p-5">
          <div className="space-y-5">
            {/* Status */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Play Status
              </label>
              <div className="grid grid-cols-3 gap-2">
                {ALL_STATUSES.map((st) => {
                  const meta = STATUS_META[st];
                  const active = status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleStatusChange(st)}
                      className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
                        active
                          ? `${meta.badgeClass} ring-2 ${meta.ringClass} shadow-sm`
                          : 'border-slate-800 bg-slate-950/50 text-slate-500 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${active ? meta.dotClass : 'bg-slate-600'}`}
                      />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                  Release Date
                </label>
                <input
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Completion Date
                  </span>
                  {!completionDate ? (
                    <button
                      type="button"
                      onClick={() => setCompletionDate(getTodayIso())}
                      className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      Set Today
                    </button>
                  ) : null}
                </label>
                <input
                  type="date"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Rating & Playtime */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Personal Rating
                </label>
                <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = (rating ?? 0) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(rating === star ? undefined : star)}
                        aria-label={`Rate ${star} out of 5`}
                        className="rounded p-0.5 transition hover:scale-110"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            filled ? 'fill-amber-400 text-amber-400' : 'text-slate-700 hover:text-slate-500'
                          }`}
                        />
                      </button>
                    );
                  })}
                  {rating ? (
                    <span className="ml-auto font-mono text-xs text-amber-300">{rating}/5</span>
                  ) : (
                    <span className="ml-auto text-xs text-slate-500">Unrated</span>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-sky-400" />
                  Playtime (hours)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={playtimeHours}
                  onChange={(e) => setPlaytimeHours(e.target.value)}
                  placeholder="e.g. 42"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Platforms & Genres */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Platforms
                </label>
                <input
                  type="text"
                  value={platformsText}
                  onChange={(e) => setPlatformsText(e.target.value)}
                  placeholder="PC, macOS, Switch"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Genres</label>
                <input
                  type="text"
                  value={genresText}
                  onChange={(e) => setGenresText(e.target.value)}
                  placeholder="RPG, Action"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Personal Notes
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write a quick review, current quest goal, or favorite moment..."
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-400 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
