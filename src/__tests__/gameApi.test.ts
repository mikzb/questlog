import { describe, expect, it } from 'vitest';
import {
  normalizeRawgSearchItems,
  normalizeSteamSearchItems,
  parseFlexibleDate,
} from '../services/gameApi';
import { parseImportPayload } from '../db/storage';

describe('parseFlexibleDate', () => {
  it('parses common Steam and RAWG date strings', () => {
    expect(parseFlexibleDate('2022-02-25')).toBe('2022-02-25');
    expect(parseFlexibleDate('Feb 24, 2022')).toBe('2022-02-24');
    expect(parseFlexibleDate('24 Feb, 2022')).toBe('2022-02-24');
    expect(parseFlexibleDate('Oct 2023')).toBe('2023-10-01');
    expect(parseFlexibleDate('Q4 2025')).toBe('2025-10-01');
    expect(parseFlexibleDate('2024')).toBe('2024-01-01');
  });

  it('returns undefined for unannounced dates', () => {
    expect(parseFlexibleDate('Coming Soon')).toBeUndefined();
    expect(parseFlexibleDate('TBA')).toBeUndefined();
    expect(parseFlexibleDate('')).toBeUndefined();
  });
});

describe('API normalizers', () => {
  it('normalizes Steam search items cleanly', () => {
    const items = normalizeSteamSearchItems([
      {
        id: 1145360,
        name: 'Hades',
        tiny_image: 'https://example.com/tiny.jpg',
        platforms: { windows: true, mac: true, linux: false },
        metascore: '93',
      },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0].externalId).toBe('steam:1145360');
    expect(items[0].platforms).toEqual(['PC', 'macOS']);
    expect(items[0].metacritic).toBe(93);
  });

  it('normalizes RAWG search items cleanly', () => {
    const items = normalizeRawgSearchItems([
      {
        id: 3498,
        name: 'Grand Theft Auto V',
        released: '2013-09-17',
        background_image: 'https://example.com/bg.jpg',
        metacritic: 92,
        genres: [{ name: 'Action' }],
        platforms: [{ platform: { name: 'PlayStation 5' } }, { platform: { name: 'PC' } }],
      },
    ]);
    expect(items[0].externalId).toBe('rawg:3498');
    expect(items[0].releaseDate).toBe('2013-09-17');
    expect(items[0].platforms).toEqual(['PlayStation 5', 'PC']);
  });
});

describe('parseImportPayload', () => {
  it('imports valid export payloads and normalizes statuses', () => {
    const json = JSON.stringify({
      version: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      games: [
        { id: 'g1', title: 'Celeste', status: 'completed', releaseDate: '2018-01-25' },
        { id: 'g2', title: 'Unknown Status Game', status: 'bogus' },
      ],
    });
    const parsed = parseImportPayload(json);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].status).toBe('completed');
    expect(parsed[1].status).toBe('backlog');
  });

  it('throws on invalid JSON structure', () => {
    expect(() => parseImportPayload('{"hello":"world"}')).toThrow();
  });
});
