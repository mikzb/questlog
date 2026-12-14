import Dexie, { type Table } from 'dexie';
import type { AppSettings, ExportPayload, GameEntry, GameStatus } from '../types/game';

class QuestLogDatabase extends Dexie {
  games!: Table<GameEntry, string>;

  constructor() {
    super('QuestLogDB');
    this.version(1).stores({
      games: 'id, title, status, releaseDate, completionDate, externalId, createdAt',
    });
  }
}

export const db = new QuestLogDatabase();

const SETTINGS_KEY = 'questlog_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  provider: 'steam',
  rawgApiKey: '',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      provider: parsed.provider === 'rawg' ? 'rawg' : 'steam',
      rawgApiKey: typeof parsed.rawgApiKey === 'string' ? parsed.rawgApiKey : '',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function getAllGames(): Promise<GameEntry[]> {
  return db.games.orderBy('createdAt').reverse().toArray();
}

export async function addGame(
  input: Omit<GameEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<GameEntry> {
  const now = new Date().toISOString();
  const entry: GameEntry = {
    ...input,
    id: input.id ?? crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  await db.games.put(entry);
  return entry;
}

export async function updateGame(
  id: string,
  changes: Partial<Omit<GameEntry, 'id' | 'createdAt'>>
): Promise<GameEntry | undefined> {
  const updatedAt = new Date().toISOString();
  await db.games.update(id, { ...changes, updatedAt });
  return db.games.get(id);
}

export async function deleteGame(id: string): Promise<void> {
  await db.games.delete(id);
}

export async function clearAllGames(): Promise<void> {
  await db.games.clear();
}

export async function bulkUpsertGames(games: GameEntry[]): Promise<number> {
  await db.games.bulkPut(games);
  return games.length;
}

export function createExportPayload(games: GameEntry[]): ExportPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    games,
  };
}

const VALID_STATUSES = new Set<GameStatus>(['backlog', 'playing', 'completed']);

export function parseImportPayload(jsonText: string): GameEntry[] {
  const parsed: unknown = JSON.parse(jsonText);
  const rawGames = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { games?: unknown }).games)
      ? (parsed as { games: unknown[] }).games
      : null;

  if (!rawGames) {
    throw new Error('Invalid backup format: expected a QuestLog JSON export containing a "games" array.');
  }

  const now = new Date().toISOString();
  const normalized: GameEntry[] = [];

  for (const item of rawGames) {
    if (typeof item !== 'object' || item === null) continue;
    const g = item as Record<string, unknown>;
    if (typeof g.title !== 'string' || !g.title.trim()) continue;

    const status: GameStatus = VALID_STATUSES.has(g.status as GameStatus)
      ? (g.status as GameStatus)
      : 'backlog';

    normalized.push({
      id: typeof g.id === 'string' && g.id ? g.id : crypto.randomUUID(),
      title: g.title.trim(),
      status,
      coverUrl: typeof g.coverUrl === 'string' ? g.coverUrl : '',
      bannerUrl: typeof g.bannerUrl === 'string' ? g.bannerUrl : undefined,
      releaseDate: typeof g.releaseDate === 'string' && g.releaseDate ? g.releaseDate : undefined,
      completionDate: typeof g.completionDate === 'string' && g.completionDate ? g.completionDate : undefined,
      platforms: Array.isArray(g.platforms) ? g.platforms.filter((p): p is string => typeof p === 'string') : [],
      genres: Array.isArray(g.genres) ? g.genres.filter((p): p is string => typeof p === 'string') : [],
      developer: typeof g.developer === 'string' ? g.developer : undefined,
      metacritic: typeof g.metacritic === 'number' ? g.metacritic : undefined,
      rating: typeof g.rating === 'number' ? Math.min(5, Math.max(1, g.rating)) : undefined,
      playtimeHours: typeof g.playtimeHours === 'number' ? Math.max(0, g.playtimeHours) : undefined,
      notes: typeof g.notes === 'string' ? g.notes : '',
      source: g.source === 'steam' || g.source === 'rawg' ? g.source : 'manual',
      externalId: typeof g.externalId === 'string' ? g.externalId : undefined,
      createdAt: typeof g.createdAt === 'string' ? g.createdAt : now,
      updatedAt: typeof g.updatedAt === 'string' ? g.updatedAt : now,
    });
  }

  if (normalized.length === 0) {
    throw new Error('No valid game entries were found in the imported file.');
  }

  return normalized;
}
