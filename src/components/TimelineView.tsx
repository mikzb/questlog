import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  MoveHorizontal,
  Plus,
  Sparkles,
  Star,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GameEntry, GameStatus, TimelineMode, TimelineZoom } from '../types/game';
import { ALL_STATUSES, STATUS_META } from '../utils/statusMeta';
import {
  TIMELINE_CARD_WIDTH,
  computeTimelineLayout,
  formatDisplayDate,
  getTodayIso,
} from '../utils/timelineLayout';
import { GameCover } from './GameCover';

interface TimelineViewProps {
  games: GameEntry[];
  onSelectGame: (game: GameEntry) => void;
  onQuickCompleteToday: (game: GameEntry) => Promise<void>;
  onOpenAdd: () => void;
  onLoadSamples: () => void;
}

const ZOOM_ORDER: TimelineZoom[] = ['year', 'quarter', 'month'];
const LANE_HEIGHT = 104;
const AXIS_HEIGHT = 48;

export function TimelineView({
  games,
  onSelectGame,
  onQuickCompleteToday,
  onOpenAdd,
  onLoadSamples,
}: TimelineViewProps) {
  const [mode, setMode] = useState<TimelineMode>('release');
  const [zoom, setZoom] = useState<TimelineZoom>('year');
  const [statusFilter, setStatusFilter] = useState<GameStatus | 'all'>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({ isDown: false, startX: 0, scrollLeft: 0, moved: false });
  const [isDragging, setIsDragging] = useState(false);

  const filteredGames = useMemo(() => {
    if (statusFilter === 'all') return games;
    return games.filter((g) => g.status === statusFilter);
  }, [games, statusFilter]);

  const todayIso = useMemo(() => getTodayIso(), []);

  const layout = useMemo(
    () => computeTimelineLayout(filteredGames, mode, zoom, todayIso),
    [filteredGames, mode, zoom, todayIso]
  );

  const releaseCount = useMemo(() => games.filter((g) => Boolean(g.releaseDate)).length, [games]);
  const completionCount = useMemo(
    () => games.filter((g) => Boolean(g.completionDate)).length,
    [games]
  );

  // Scroll to most recent plotted item or today when switching mode or zoom
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const anchorX =
      layout.items.length > 0
        ? layout.items[layout.items.length - 1].x
        : (layout.todayX ?? 0);
    const targetScroll = Math.max(0, anchorX - el.clientWidth * 0.65);
    el.scrollTo({ left: targetScroll, behavior: 'smooth' });
  }, [mode, zoom]);

  const scrollToX = (x: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const target = Math.max(0, x - el.clientWidth * 0.25);
    el.scrollTo({ left: target, behavior: 'smooth' });
  };

  const handleZoomStep = (delta: number) => {
    const idx = ZOOM_ORDER.indexOf(zoom);
    const nextIdx = Math.min(ZOOM_ORDER.length - 1, Math.max(0, idx + delta));
    setZoom(ZOOM_ORDER[nextIdx]);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.isDown) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true;
      setIsDragging(true);
    }
    if (drag.moved && scrollerRef.current) {
      scrollerRef.current.scrollLeft = drag.scrollLeft - dx;
    }
  };

  const handlePointerUp = () => {
    dragStateRef.current.isDown = false;
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
      setIsDragging(false);
    }, 0);
  };

  const maxBucketCount = useMemo(
    () => Math.max(1, ...layout.yearBuckets.map((b) => b.count)),
    [layout.yearBuckets]
  );

  if (games.length === 0) {
    return (
      <section className="mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
          <Calendar className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Your Timeline Awaits</h2>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          Add games to visualize your gaming history by original release date or by the dates you completed them.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenAdd}
            className="flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-400"
          >
            <Plus className="h-4 w-4" />
            Add a Game
          </button>
          <button
            type="button"
            onClick={onLoadSamples}
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            Load Sample Library
          </button>
        </div>
      </section>
    );
  }

  const canvasHeight = AXIS_HEIGHT + 36 + layout.laneCount * LANE_HEIGHT + 32;

  return (
    <section className="mx-auto max-w-[1440px] space-y-4 px-4 py-6 sm:px-6">
      {/* Top Timeline Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-3.5 xl:flex-row xl:items-center xl:justify-between">
        {/* Axis Mode Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setMode('release')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === 'release'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>By Release Date</span>
              <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
                {releaseCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode('completion')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === 'completion'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CalendarCheck2 className="h-3.5 w-3.5" />
              <span>By Completion Date</span>
              <span className="rounded bg-black/20 px-1.5 py-0.5 font-mono text-[10px]">
                {completionCount}
              </span>
            </button>
          </div>

          {/* Status Filter */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                statusFilter === 'all'
                  ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            {ALL_STATUSES.map((st) => {
              const meta = STATUS_META[st];
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? meta.badgeClass
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Zoom & Jump Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => handleZoomStep(-1)}
              disabled={zoom === 'year'}
              aria-label="Zoom out"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            {ZOOM_ORDER.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                  zoom === z
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {z}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleZoomStep(1)}
              disabled={zoom === 'month'}
              aria-label="Zoom in"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {layout.todayX !== null ? (
            <button
              type="button"
              onClick={() => scrollToX(layout.todayX!)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-indigo-300 transition hover:border-indigo-500/50 hover:bg-indigo-500/10"
            >
              <Compass className="h-3.5 w-3.5" />
              Today
            </button>
          ) : null}
        </div>
      </div>

      {/* Interactive Year Jump Scrubber */}
      {layout.yearBuckets.length > 0 ? (
        <div className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Jump to Year
          </span>
          <div className="flex items-end gap-1.5">
            {layout.yearBuckets.map((bucket) => {
              const barPct = bucket.count > 0 ? Math.max(20, (bucket.count / maxBucketCount) * 100) : 0;
              return (
                <button
                  key={bucket.year}
                  type="button"
                  onClick={() => scrollToX(bucket.x)}
                  title={`Jump to ${bucket.year} (${bucket.count} ${bucket.count === 1 ? 'game' : 'games'})`}
                  className={`group flex flex-col items-center gap-1 rounded-lg border px-2.5 py-1.5 transition ${
                    bucket.count > 0
                      ? 'border-slate-700/80 bg-slate-950/80 hover:border-indigo-500/60 hover:bg-indigo-500/10'
                      : 'border-slate-800/50 bg-slate-950/30 opacity-55 hover:opacity-100'
                  }`}
                >
                  <div className="flex h-4 w-8 items-end justify-center">
                    {bucket.count > 0 ? (
                      <div
                        style={{ height: `${barPct}%` }}
                        className={`w-full rounded-t-sm transition ${
                          mode === 'completion'
                            ? 'bg-emerald-400/75 group-hover:bg-emerald-400'
                            : 'bg-indigo-400/75 group-hover:bg-indigo-400'
                        }`}
                      />
                    ) : (
                      <div className="h-[2px] w-full rounded bg-slate-800" />
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-[11px] font-semibold text-slate-200">
                      {bucket.year}
                    </span>
                    {bucket.count > 0 ? (
                      <span className="font-mono text-[10px] text-slate-400">({bucket.count})</span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="ml-auto hidden shrink-0 items-center gap-1.5 pl-3 text-[11px] text-slate-500 lg:flex">
            <MoveHorizontal className="h-3.5 w-3.5" />
            Drag or scroll horizontally
          </div>
        </div>
      ) : null}

      {/* Main Interactive Timeline Viewport */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-950/90 shadow-inner shadow-black/40">
        {layout.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <CalendarCheck2 className="mb-3 h-9 w-9 text-slate-700" />
            <h3 className="text-base font-semibold text-slate-200">
              No games have a {mode === 'release' ? 'release' : 'completion'} date yet
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-400">
              {mode === 'completion'
                ? 'Mark a game as Completed (or pick one from the undated tray below) to start plotting your completion timeline.'
                : 'Click any game below to assign a release date.'}
            </p>
          </div>
        ) : (
          <div
            ref={scrollerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`timeline-grid-bg relative overflow-x-auto select-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div
              className="relative"
              style={{
                width: `${layout.totalWidth}px`,
                height: `${Math.max(340, canvasHeight)}px`,
              }}
            >
              {/* Top Ruler Bar */}
              <div
                className="sticky top-0 z-10 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-md"
                style={{ height: `${AXIS_HEIGHT}px` }}
              >
                {layout.ticks.map((tick, idx) => (
                  <div
                    key={`${tick.year}-${tick.label}-${idx}`}
                    style={{ left: `${tick.x}px` }}
                    className="absolute top-0 flex h-full -translate-x-1/2 flex-col items-center justify-end pb-2"
                  >
                    <span
                      className={
                        tick.isMajor
                          ? 'rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-slate-100'
                          : 'font-mono text-[10px] font-medium text-slate-500'
                      }
                    >
                      {tick.label}
                    </span>
                  </div>
                ))}

                {/* Axis connector pins for every plotted item */}
                {layout.items.map((item) => {
                  const meta = STATUS_META[item.game.status];
                  const isHovered = hoveredId === item.game.id;
                  return (
                    <div
                      key={`pin-${item.game.id}`}
                      style={{ left: `${item.x + 12}px` }}
                      className="pointer-events-none absolute -bottom-[5px] -translate-x-1/2 transition-transform"
                    >
                      <span
                        className={`block rounded-full border-2 border-slate-950 transition-all ${meta.dotClass} ${
                          isHovered ? 'h-3.5 w-3.5 scale-125 shadow-lg' : 'h-2.5 w-2.5'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Vertical Gridlines */}
              {layout.ticks.map((tick, idx) => (
                <div
                  key={`grid-${tick.year}-${tick.label}-${idx}`}
                  style={{ left: `${tick.x}px`, top: `${AXIS_HEIGHT}px` }}
                  className={`pointer-events-none absolute bottom-0 w-px ${
                    tick.isMajor ? 'bg-slate-800/80' : 'bg-slate-800/30'
                  }`}
                />
              ))}

              {/* Today Marker Line */}
              {layout.todayX !== null ? (
                <div
                  style={{ left: `${layout.todayX}px`, top: `${AXIS_HEIGHT}px` }}
                  className="pointer-events-none absolute bottom-0 z-10 w-px bg-gradient-to-b from-indigo-400 via-indigo-500/70 to-transparent"
                >
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-md shadow-indigo-500/40">
                    Today
                  </span>
                </div>
              ) : null}

              {/* Stems & Game Cards */}
              {layout.items.map((item) => {
                const meta = STATUS_META[item.game.status];
                const top = AXIS_HEIGHT + 28 + item.lane * LANE_HEIGHT;
                const isHovered = hoveredId === item.game.id;
                const stemHeight = top - AXIS_HEIGHT;

                return (
                  <div key={item.game.id}>
                    {/* Connector stem from ruler down to card */}
                    <div
                      style={{
                        left: `${item.x + 12}px`,
                        top: `${AXIS_HEIGHT}px`,
                        height: `${stemHeight}px`,
                        backgroundColor: isHovered ? meta.accentHex : 'rgba(100, 116, 139, 0.35)',
                      }}
                      className="pointer-events-none absolute w-px transition-colors"
                    />

                    {/* Card */}
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredId(item.game.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => {
                        if (dragStateRef.current.moved) return;
                        onSelectGame(item.game);
                      }}
                      style={{
                        left: `${item.x}px`,
                        top: `${top}px`,
                        width: `${TIMELINE_CARD_WIDTH}px`,
                      }}
                      className={`group absolute flex h-[86px] items-center gap-2.5 overflow-hidden rounded-xl border bg-slate-900/95 p-2 text-left transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                        isHovered
                          ? 'z-20 -translate-y-0.5 border-indigo-400/70 bg-slate-900 shadow-xl shadow-black/60'
                          : 'z-10 border-slate-800/90 hover:border-slate-700'
                      }`}
                    >
                      {/* Status color strip */}
                      <span
                        style={{ backgroundColor: meta.accentHex }}
                        className="absolute bottom-0 left-0 top-0 w-1"
                      />

                      <GameCover
                        title={item.game.title}
                        coverUrl={item.game.coverUrl}
                        bannerUrl={item.game.bannerUrl}
                        className="ml-1 h-[68px] w-[48px] shrink-0 rounded-lg border border-slate-800"
                      />

                      <div className="min-w-0 flex-1 pr-0.5">
                        <h4 className="line-clamp-2 text-xs font-bold leading-snug text-white group-hover:text-indigo-200">
                          {item.game.title}
                        </h4>
                        <p className="mt-1 font-mono text-[10px] font-medium text-slate-400">
                          {formatDisplayDate(item.dateIso)}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-semibold ${meta.badgeClass}`}
                          >
                            {meta.shortLabel}
                          </span>
                          {item.game.rating ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-300">
                              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                              {item.game.rating}
                            </span>
                          ) : item.game.metacritic ? (
                            <span className="font-mono text-[10px] text-emerald-300/90">
                              MC {item.game.metacritic}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Undated / Unscheduled Tray */}
      {layout.undated.length > 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Not on {mode === 'release' ? 'Release' : 'Completion'} Timeline ({layout.undated.length})
              </h3>
              <p className="text-xs text-slate-500">
                {mode === 'completion'
                  ? 'Games without a completion date yet — click a game to set one or mark it completed today.'
                  : 'Games missing a release date — click any game to assign one.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {layout.undated.map((game) => {
              const meta = STATUS_META[game.status];
              return (
                <div
                  key={game.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/75 py-1.5 pl-2 pr-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectGame(game)}
                    className="flex items-center gap-2 text-left hover:text-indigo-200"
                  >
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    <span className="max-w-[180px] truncate text-xs font-medium text-slate-200">
                      {game.title}
                    </span>
                  </button>
                  {mode === 'completion' ? (
                    <button
                      type="button"
                      onClick={() => onQuickCompleteToday(game)}
                      title="Mark completed today"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Complete Today
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
