import type { GameStatus } from '../types/game';

export interface StatusStyle {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  ringClass: string;
  accentHex: string;
}

export const STATUS_META: Record<GameStatus, StatusStyle> = {
  backlog: {
    label: 'Backlog',
    shortLabel: 'Backlog',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
    ringClass: 'ring-amber-500/40',
    accentHex: '#fbbf24',
  },
  playing: {
    label: 'Playing',
    shortLabel: 'Playing',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dotClass: 'bg-sky-400',
    ringClass: 'ring-sky-500/40',
    accentHex: '#38bdf8',
  },
  completed: {
    label: 'Completed',
    shortLabel: 'Done',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
    ringClass: 'ring-emerald-500/40',
    accentHex: '#34d399',
  },
};

export const ALL_STATUSES: GameStatus[] = ['backlog', 'playing', 'completed'];

const GRADIENTS = [
  'from-indigo-900 via-slate-900 to-violet-950',
  'from-emerald-900 via-slate-900 to-teal-950',
  'from-sky-900 via-slate-900 to-indigo-950',
  'from-rose-900 via-slate-900 to-amber-950',
  'from-fuchsia-900 via-slate-900 to-purple-950',
  'from-amber-900 via-slate-900 to-orange-950',
];

export function getTitleGradient(title: string): string {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  }
  return GRADIENTS[hash % GRADIENTS.length];
}
