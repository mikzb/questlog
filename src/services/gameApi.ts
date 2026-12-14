import type { AppSettings, MetadataSearchResult } from '../types/game';

const MONTHS: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

/**
 * Normalizes diverse API date formats (ISO, "Feb 24, 2022", "24 Feb, 2022",
 * "Oct 2023", "Q4 2025", "2024") into YYYY-MM-DD.
 */
export function parseFlexibleDate(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || /coming soon|tba|tbd|to be announced/i.test(trimmed)) {
    return undefined;
  }

  // Exact YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // "Feb 24, 2022" or "February 24 2022"
  const mdyMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (mdyMatch) {
    const month = MONTHS[mdyMatch[1].toLowerCase()];
    if (month) {
      return `${mdyMatch[3]}-${month}-${mdyMatch[2].padStart(2, '0')}`;
    }
  }

  // "24 Feb, 2022" or "24 February 2022"
  const dmyMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (dmyMatch) {
    const month = MONTHS[dmyMatch[2].toLowerCase()];
    if (month) {
      return `${dmyMatch[3]}-${month}-${dmyMatch[1].padStart(2, '0')}`;
    }
  }

  // "Oct 2023" or "October 2023"
  const myMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (myMatch) {
    const month = MONTHS[myMatch[1].toLowerCase()];
    if (month) {
      return `${myMatch[2]}-${month}-01`;
    }
  }

  // "Q1 2025" .. "Q4 2025"
  const qMatch = trimmed.match(/^Q([1-4])\s+(\d{4})$/i);
  if (qMatch) {
    const qMonth = String((Number(qMatch[1]) - 1) * 3 + 1).padStart(2, '0');
    return `${qMatch[2]}-${qMonth}-01`;
  }

  // Bare 4-digit year "2024"
  const yearMatch = trimmed.match(/^(\d{4})$/);
  if (yearMatch) {
    return `${yearMatch[1]}-01-01`;
  }

  return undefined;
}

interface SteamSearchItem {
  id: number;
  name: string;
  tiny_image?: string;
  platforms?: {
    windows?: boolean;
    mac?: boolean;
    linux?: boolean;
  };
  metascore?: string;
}

interface SteamSearchResponse {
  total: number;
  items?: SteamSearchItem[];
}

interface SteamAppDetailsData {
  name?: string;
  header_image?: string;
  short_description?: string;
  developers?: string[];
  genres?: Array<{ description: string }>;
  platforms?: {
    windows?: boolean;
    mac?: boolean;
    linux?: boolean;
  };
  metacritic?: { score?: number };
  release_date?: {
    coming_soon?: boolean;
    date?: string;
  };
}

interface RawgGameItem {
  id: number;
  name: string;
  released?: string | null;
  background_image?: string | null;
  metacritic?: number | null;
  genres?: Array<{ name: string }>;
  platforms?: Array<{ platform: { name: string } }>;
}

interface RawgSearchResponse {
  results?: RawgGameItem[];
}

function extractSteamPlatforms(platforms?: {
  windows?: boolean;
  mac?: boolean;
  linux?: boolean;
}): string[] {
  if (!platforms) return ['PC'];
  const list: string[] = [];
  if (platforms.windows) list.push('PC');
  if (platforms.mac) list.push('macOS');
  if (platforms.linux) list.push('Linux');
  return list.length > 0 ? list : ['PC'];
}

export function normalizeSteamSearchItems(items: SteamSearchItem[]): MetadataSearchResult[] {
  return items.slice(0, 12).map((item) => {
    const appId = String(item.id);
    const metaNum = item.metascore ? Number.parseInt(item.metascore, 10) : NaN;
    return {
      externalId: `steam:${appId}`,
      source: 'steam',
      title: item.name,
      coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`,
      bannerUrl:
        item.tiny_image ||
        `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`,
      platforms: extractSteamPlatforms(item.platforms),
      genres: [],
      metacritic: Number.isFinite(metaNum) ? metaNum : undefined,
    };
  });
}

export function normalizeRawgSearchItems(items: RawgGameItem[]): MetadataSearchResult[] {
  return items.slice(0, 12).map((item) => ({
    externalId: `rawg:${item.id}`,
    source: 'rawg',
    title: item.name,
    coverUrl: item.background_image ?? '',
    bannerUrl: item.background_image ?? undefined,
    releaseDate: parseFlexibleDate(item.released),
    platforms: (item.platforms ?? []).map((p) => p.platform.name).slice(0, 5),
    genres: (item.genres ?? []).map((g) => g.name).slice(0, 4),
    metacritic: typeof item.metacritic === 'number' ? item.metacritic : undefined,
  }));
}

export async function enrichSteamDetails(
  result: MetadataSearchResult,
  signal?: AbortSignal
): Promise<MetadataSearchResult> {
  if (result.source !== 'steam') return result;
  const appId = result.externalId.replace(/^steam:/, '');
  try {
    const res = await fetch(`/api/steam/appdetails?appids=${encodeURIComponent(appId)}&l=english`, {
      signal,
    });
    if (!res.ok) return result;
    const json = (await res.json()) as Record<string, { success?: boolean; data?: SteamAppDetailsData }>;
    const entry = json[appId];
    if (!entry?.success || !entry.data) return result;
    const data = entry.data;
    return {
      ...result,
      title: data.name || result.title,
      bannerUrl: data.header_image || result.bannerUrl,
      releaseDate: parseFlexibleDate(data.release_date?.date) ?? result.releaseDate,
      platforms: data.platforms ? extractSteamPlatforms(data.platforms) : result.platforms,
      genres: data.genres ? data.genres.map((g) => g.description).slice(0, 4) : result.genres,
      developer: data.developers?.[0] || result.developer,
      metacritic: data.metacritic?.score ?? result.metacritic,
      summary: data.short_description,
    };
  } catch {
    return result;
  }
}

export async function searchGames(
  query: string,
  settings: AppSettings,
  signal?: AbortSignal
): Promise<MetadataSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (settings.provider === 'rawg') {
    if (!settings.rawgApiKey.trim()) {
      throw new Error(
        'RAWG API key is missing. Open Settings to paste your free RAWG key, or switch back to Steam (Zero-Setup).'
      );
    }
    const url = `/api/rawg/games?key=${encodeURIComponent(settings.rawgApiKey.trim())}&search=${encodeURIComponent(trimmed)}&page_size=12`;
    const res = await fetch(url, { signal });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error('RAWG rejected the API key. Double-check your key in Settings.');
      }
      throw new Error(`RAWG search failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as RawgSearchResponse;
    return normalizeRawgSearchItems(data.results ?? []);
  }

  // Default: Steam Storefront API (zero API key required, proxied locally via Vite)
  const url = `/api/steam/storesearch/?term=${encodeURIComponent(trimmed)}&l=english&cc=US`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Steam search failed (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as SteamSearchResponse;
  return normalizeSteamSearchItems(data.items ?? []);
}
