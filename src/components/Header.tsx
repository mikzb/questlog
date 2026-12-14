import { CalendarRange, Gamepad2, LayoutGrid, Plus, Settings } from 'lucide-react';
import type { ActiveView, ApiProvider, GameEntry } from '../types/game';

interface HeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  games: GameEntry[];
  provider: ApiProvider;
  onOpenAdd: () => void;
  onOpenSettings: () => void;
}

export function Header({
  activeView,
  onChangeView,
  games,
  provider,
  onOpenAdd,
  onOpenSettings,
}: HeaderProps) {
  const backlogCount = games.filter((g) => g.status === 'backlog').length;
  const playingCount = games.filter((g) => g.status === 'playing').length;
  const completedCount = games.filter((g) => g.status === 'completed').length;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
            <Gamepad2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white">QuestLog</h1>
              <span className="rounded-full border border-slate-700/80 bg-slate-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Local-First
              </span>
            </div>
            <p className="hidden text-xs text-slate-400 sm:block">
              {games.length} {games.length === 1 ? 'game' : 'games'} ·{' '}
              <span className="text-amber-300/90">{backlogCount} backlog</span> ·{' '}
              <span className="text-sky-300/90">{playingCount} playing</span> ·{' '}
              <span className="text-emerald-300/90">{completedCount} completed</span>
            </p>
          </div>
        </div>

        {/* Center View Switcher */}
        <nav
          aria-label="Primary views"
          className="flex items-center rounded-xl border border-slate-800 bg-slate-900/90 p-1"
        >
          <button
            type="button"
            onClick={() => onChangeView('library')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              activeView === 'library'
                ? 'bg-indigo-500/20 text-indigo-200 shadow-sm ring-1 ring-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Library</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('timeline')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              activeView === 'timeline'
                ? 'bg-indigo-500/20 text-indigo-200 shadow-sm ring-1 ring-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CalendarRange className="h-4 w-4" />
            <span>Timeline</span>
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            title={`Settings (Metadata API: ${provider.toUpperCase()})`}
            className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden md:inline">
              {provider === 'rawg' ? 'RAWG API' : 'Steam API'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAdd}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Game</span>
          </button>
        </div>
      </div>
    </header>
  );
}
