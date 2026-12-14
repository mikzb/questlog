import type { GameEntry, TimelineMode, TimelineZoom } from '../types/game';

export const MS_PER_DAY = 86_400_000;
export const TIMELINE_PADDING_X = 64;
export const TIMELINE_CARD_WIDTH = 204;
export const TIMELINE_CARD_GAP = 16;

export interface TimelineItem {
  game: GameEntry;
  dateIso: string;
  timestamp: number;
  x: number;
  lane: number;
}

export interface TimelineTick {
  label: string;
  x: number;
  isMajor: boolean;
  year: number;
}

export interface YearBucket {
  year: number;
  count: number;
  x: number;
}

export interface TimelineLayout {
  items: TimelineItem[];
  undated: GameEntry[];
  ticks: TimelineTick[];
  yearBuckets: YearBucket[];
  startMs: number;
  endMs: number;
  totalWidth: number;
  laneCount: number;
  todayX: number | null;
  pxPerDay: number;
}

export function getZoomPixelsPerDay(zoom: TimelineZoom): number {
  switch (zoom) {
    case 'year':
      return 0.62;
    case 'quarter':
      return 1.75;
    case 'month':
      return 4.8;
  }
}

export function parseDateMs(iso?: string): number | null {
  if (!iso) return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const ms = Date.UTC(year, month - 1, day);
  // Validate calendar rollover (e.g. Feb 30)
  const d = new Date(ms);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }
  return ms;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDisplayDate(iso?: string): string {
  const ms = parseDateMs(iso);
  if (ms === null) return 'Undated';
  const d = new Date(ms);
  return `${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeTimelineLayout(
  games: GameEntry[],
  mode: TimelineMode,
  zoom: TimelineZoom,
  todayIso: string = getTodayIso()
): TimelineLayout {
  const pxPerDay = getZoomPixelsPerDay(zoom);
  const dated: Array<{ game: GameEntry; dateIso: string; timestamp: number }> = [];
  const undated: GameEntry[] = [];

  for (const game of games) {
    const rawDate = mode === 'release' ? game.releaseDate : game.completionDate;
    const ts = parseDateMs(rawDate);
    if (ts !== null && rawDate) {
      dated.push({ game, dateIso: rawDate, timestamp: ts });
    } else {
      undated.push(game);
    }
  }

  dated.sort((a, b) => a.timestamp - b.timestamp || a.game.title.localeCompare(b.game.title));
  undated.sort((a, b) => a.title.localeCompare(b.title));

  const todayMs = parseDateMs(todayIso) ?? Date.UTC(2026, 0, 1);
  const todayYear = new Date(todayMs).getUTCFullYear();

  let minYear: number;
  let maxYear: number;

  if (dated.length === 0) {
    minYear = todayYear - 1;
    maxYear = todayYear;
  } else {
    minYear = new Date(dated[0].timestamp).getUTCFullYear();
    maxYear = new Date(dated[dated.length - 1].timestamp).getUTCFullYear();
    if (todayYear >= minYear - 1 && todayYear <= maxYear + 1) {
      maxYear = Math.max(maxYear, todayYear);
    }
  }

  const startMs = Date.UTC(minYear, 0, 1);
  const endMs = Date.UTC(maxYear + 1, 0, 1);

  const msToX = (ms: number) => TIMELINE_PADDING_X + ((ms - startMs) / MS_PER_DAY) * pxPerDay;

  // Greedy collision-free lane packing
  const laneRightEdges: number[] = [];
  const items: TimelineItem[] = [];

  for (const entry of dated) {
    const x = msToX(entry.timestamp);
    let assignedLane = -1;
    for (let i = 0; i < laneRightEdges.length; i++) {
      if (laneRightEdges[i] <= x) {
        assignedLane = i;
        break;
      }
    }
    if (assignedLane === -1) {
      assignedLane = laneRightEdges.length;
      laneRightEdges.push(0);
    }
    laneRightEdges[assignedLane] = x + TIMELINE_CARD_WIDTH + TIMELINE_CARD_GAP;
    items.push({
      game: entry.game,
      dateIso: entry.dateIso,
      timestamp: entry.timestamp,
      x,
      lane: assignedLane,
    });
  }

  // Generate ticks & year buckets
  const ticks: TimelineTick[] = [];
  const yearCounts = new Map<number, number>();
  for (const item of items) {
    const yr = new Date(item.timestamp).getUTCFullYear();
    yearCounts.set(yr, (yearCounts.get(yr) ?? 0) + 1);
  }

  const yearBuckets: YearBucket[] = [];

  for (let yr = minYear; yr <= maxYear + 1; yr++) {
    const yrMs = Date.UTC(yr, 0, 1);
    const yrX = msToX(yrMs);
    ticks.push({
      label: String(yr),
      x: yrX,
      isMajor: true,
      year: yr,
    });

    if (yr <= maxYear) {
      yearBuckets.push({
        year: yr,
        count: yearCounts.get(yr) ?? 0,
        x: yrX,
      });

      if (zoom === 'quarter') {
        for (const q of [1, 2, 3]) {
          const qMs = Date.UTC(yr, q * 3, 1);
          ticks.push({
            label: `Q${q + 1}`,
            x: msToX(qMs),
            isMajor: false,
            year: yr,
          });
        }
      } else if (zoom === 'month') {
        for (let m = 1; m < 12; m++) {
          const mMs = Date.UTC(yr, m, 1);
          ticks.push({
            label: SHORT_MONTHS[m],
            x: msToX(mMs),
            isMajor: false,
            year: yr,
          });
        }
      }
    }
  }

  const maxCardRight = items.reduce((acc, item) => Math.max(acc, item.x + TIMELINE_CARD_WIDTH), 0);
  const axisEnd = msToX(endMs);
  const totalWidth = Math.max(axisEnd, maxCardRight) + TIMELINE_PADDING_X;

  const todayX = todayMs >= startMs && todayMs <= endMs ? msToX(todayMs) : null;

  return {
    items,
    undated,
    ticks,
    yearBuckets,
    startMs,
    endMs,
    totalWidth,
    laneCount: Math.max(1, laneRightEdges.length),
    todayX,
    pxPerDay,
  };
}
