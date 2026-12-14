import { Calendar, CheckCircle2, Clock, Star } from 'lucide-react';
import type { GameEntry, GameStatus } from '../types/game';
import { ALL_STATUSES, STATUS_META } from '../utils/statusMeta';
import { formatDisplayDate } from '../utils/timelineLayout';
import { GameCover } from './GameCover';

interface GameCardProps {
  game: GameEntry;
  onSelect: (game: GameEntry) => void;
  onChangeStatus: (game: GameEntry, status: GameStatus) => void;
}

export function GameCard({ game, onSelect, onChangeStatus }: GameCardProps) {
  const statusInfo = STATUS_META[game.status];

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 transition duration-200 hover:-translate-y-0.5 hover:border-slate-700 hover:bg-slate-900 hover:shadow-xl hover:shadow-black/40">
      {/* Poster Cover */}
      <button
        type="button"
        onClick={() => onSelect(game)}
        className="relative aspect-[3/4] w-full overflow-hidden bg-slate-950 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
      >
        <GameCover
          title={game.title}
          coverUrl={game.coverUrl}
          bannerUrl={game.bannerUrl}
          className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-90" />

        {/* Top Badges */}
        <div className="absolute left-2.5 right-2.5 top-2.5 flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border bg-slate-950/85 px-2.5 py-0.5 text-[11px] font-semibold shadow-md backdrop-blur-md ${
              game.status === 'backlog'
                ? 'border-amber-400/50 text-amber-300'
                : game.status === 'playing'
                  ? 'border-sky-400/50 text-sky-300'
                  : 'border-emerald-400/50 text-emerald-300'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${statusInfo.dotClass} ${
                game.status === 'playing' ? 'animate-pulse' : ''
              }`}
            />
            {statusInfo.label}
          </span>

          {game.metacritic ? (
            <span
              title="Metacritic score"
              className="rounded-lg border border-white/15 bg-slate-950/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300 backdrop-blur-md"
            >
              {game.metacritic}
            </span>
          ) : null}
        </div>

        {/* Bottom Title Overlay */}
        <div className="absolute bottom-2.5 left-3 right-3">
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-white drop-shadow">
            {game.title}
          </h3>
          {game.developer ? (
            <p className="mt-0.5 truncate text-[11px] text-slate-300/80">{game.developer}</p>
          ) : null}
        </div>
      </button>

      {/* Metadata & Quick Status Switcher */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-3">
        <div className="space-y-1.5 text-xs text-slate-400">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span className="truncate">
                {game.releaseDate ? formatDisplayDate(game.releaseDate) : 'Release undated'}
              </span>
            </span>

            {game.rating ? (
              <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-amber-300">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {game.rating}
              </span>
            ) : null}
          </div>

          {game.completionDate ? (
            <div className="flex items-center gap-1.5 text-emerald-300/90">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Completed {formatDisplayDate(game.completionDate)}</span>
            </div>
          ) : game.playtimeHours ? (
            <div className="flex items-center gap-1.5 text-slate-400">
              <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span>{game.playtimeHours}h logged</span>
            </div>
          ) : null}

          {game.genres.length > 0 ? (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {game.genres.slice(0, 2).map((genre) => (
                <span
                  key={genre}
                  className="rounded-md bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-300"
                >
                  {genre}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* 1-Click Status Switcher */}
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-950/70 p-1 ring-1 ring-slate-800/80">
          {ALL_STATUSES.map((st) => {
            const active = game.status === st;
            const meta = STATUS_META[st];
            return (
              <button
                key={st}
                type="button"
                onClick={() => onChangeStatus(game, st)}
                className={`rounded-lg py-1 text-[11px] font-medium transition ${
                  active
                    ? `${meta.badgeClass} border shadow-sm`
                    : 'border border-transparent text-slate-500 hover:bg-slate-800/70 hover:text-slate-200'
                }`}
              >
                {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}
