export type GameStatus = 'backlog' | 'playing' | 'completed';

export type ApiProvider = 'steam' | 'rawg';

export type TimelineMode = 'release' | 'completion';

export type TimelineZoom = 'year' | 'quarter' | 'month';

export type ActiveView = 'library' | 'timeline';

export interface GameEntry {
  id: string;
  title: string;
  status: GameStatus;
  coverUrl: string;
  bannerUrl?: string;
  releaseDate?: string; // YYYY-MM-DD
  completionDate?: string; // YYYY-MM-DD
  platforms: string[];
  genres: string[];
  developer?: string;
  metacritic?: number;
  rating?: number; // 1..5
  playtimeHours?: number;
  notes: string;
  source: 'steam' | 'rawg' | 'manual';
  externalId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MetadataSearchResult {
  externalId: string;
  source: 'steam' | 'rawg';
  title: string;
  coverUrl: string;
  bannerUrl?: string;
  releaseDate?: string;
  platforms: string[];
  genres: string[];
  developer?: string;
  metacritic?: number;
  summary?: string;
}

export interface AppSettings {
  provider: ApiProvider;
  rawgApiKey: string;
}

export interface ExportPayload {
  version: 1;
  exportedAt: string;
  games: GameEntry[];
}
