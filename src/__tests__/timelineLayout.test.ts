import { describe, expect, it } from 'vitest';
import {
  TIMELINE_CARD_GAP,
  TIMELINE_CARD_WIDTH,
  computeTimelineLayout,
  formatDisplayDate,
  parseDateMs,
} from '../utils/timelineLayout';
import type { GameEntry } from '../types/game';

function makeGame(overrides: Partial<GameEntry>): GameEntry {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    title: overrides.title ?? 'Test Game',
    status: overrides.status ?? 'backlog',
    coverUrl: '',
    platforms: ['PC'],
    genres: ['RPG'],
    notes: '',
    source: 'manual',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('parseDateMs & formatDisplayDate', () => {
  it('parses valid YYYY-MM-DD in UTC without rollover', () => {
    const ms = parseDateMs('2022-02-25');
    expect(ms).toBe(Date.UTC(2022, 1, 25));
    expect(formatDisplayDate('2022-02-25')).toBe('Feb 25, 2022');
  });

  it('rejects impossible calendar dates', () => {
    expect(parseDateMs('2024-02-30')).toBeNull();
    expect(parseDateMs('not-a-date')).toBeNull();
    expect(formatDisplayDate(undefined)).toBe('Undated');
  });
});

describe('computeTimelineLayout', () => {
  it('separates dated and undated games according to mode', () => {
    const games: GameEntry[] = [
      makeGame({ id: '1', title: 'Hades', releaseDate: '2020-09-17', completionDate: '2024-03-14', status: 'completed' }),
      makeGame({ id: '2', title: 'Cyberpunk 2077', releaseDate: '2020-12-10', status: 'backlog' }),
      makeGame({ id: '3', title: 'Undated Indie', status: 'backlog' }),
    ];

    const releaseLayout = computeTimelineLayout(games, 'release', 'year', '2026-06-01');
    expect(releaseLayout.items.map((i) => i.game.id)).toEqual(['1', '2']);
    expect(releaseLayout.undated.map((g) => g.id)).toEqual(['3']);

    const completionLayout = computeTimelineLayout(games, 'completion', 'year', '2026-06-01');
    expect(completionLayout.items.map((i) => i.game.id)).toEqual(['1']);
    expect(completionLayout.undated.map((g) => g.id)).toEqual(['2', '3']);
  });

  it('packs overlapping dates into distinct non-overlapping lanes', () => {
    const games: GameEntry[] = [
      makeGame({ id: 'a', title: 'Game A', releaseDate: '2024-05-01' }),
      makeGame({ id: 'b', title: 'Game B', releaseDate: '2024-05-01' }),
      makeGame({ id: 'c', title: 'Game C', releaseDate: '2024-05-10' }),
    ];

    const layout = computeTimelineLayout(games, 'release', 'year', '2026-01-01');
    expect(layout.laneCount).toBe(3);

    // Verify no two items in the same lane collide horizontally
    const byLane = new Map<number, typeof layout.items>();
    for (const item of layout.items) {
      const list = byLane.get(item.lane) ?? [];
      list.push(item);
      byLane.set(item.lane, list);
    }
    for (const laneItems of byLane.values()) {
      laneItems.sort((a, b) => a.x - b.x);
      for (let i = 1; i < laneItems.length; i++) {
        expect(laneItems[i].x - laneItems[i - 1].x).toBeGreaterThanOrEqual(
          TIMELINE_CARD_WIDTH + TIMELINE_CARD_GAP - 0.001
        );
      }
    }
  });

  it('expands timeline width as zoom increases from year -> quarter -> month', () => {
    const games = [
      makeGame({ id: '1', title: 'Old Game', releaseDate: '2020-01-15' }),
      makeGame({ id: '2', title: 'New Game', releaseDate: '2025-11-20' }),
    ];
    const yearLayout = computeTimelineLayout(games, 'release', 'year', '2026-01-01');
    const quarterLayout = computeTimelineLayout(games, 'release', 'quarter', '2026-01-01');
    const monthLayout = computeTimelineLayout(games, 'release', 'month', '2026-01-01');

    expect(quarterLayout.totalWidth).toBeGreaterThan(yearLayout.totalWidth);
    expect(monthLayout.totalWidth).toBeGreaterThan(quarterLayout.totalWidth);
  });
});
