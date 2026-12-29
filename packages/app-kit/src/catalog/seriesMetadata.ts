import { isObjectLike, readRecordBoolean, readRecordNumber, readRecordString } from '@openwebclient/ui-kit/dom-utils';

/** Normalized season descriptor extracted from backend or sample item payloads. */
export interface CatalogSeasonLike {
  readonly id: string;
  readonly title: string;
}

/** Normalized episode descriptor extracted from backend or sample item payloads. */
export interface CatalogEpisodeLike {
  id: string;
  title: string;
  seasonId?: string;
  episodeNumber?: number;
  durationLabel?: string;
  durationSec?: number;
  watched?: boolean;
  progressPct?: number;
  streamUrl?: string;
  streamFormat?: string;
  [key: string]: unknown;
}

/** Minimal series item shape accepted by `buildSeriesEpisodes`. */
export interface CatalogSeriesSourceLike {
  readonly id: string;
  readonly title: string;
  readonly durationLabel?: string;
  readonly progressPct?: number;
}

/** Builds deterministic fallback episodes when a series has no backend episode list. */
export const buildSeriesEpisodes = (item: CatalogSeriesSourceLike): CatalogEpisodeLike[] => [
  {
    id: `${item.id}-s1e1`,
    seasonId: 's1',
    title: `${item.title} — Episode 1: Opening Arc`,
    episodeNumber: 1,
    durationLabel: item.durationLabel || '24m',
    watched: (item.progressPct ?? 0) >= 90,
    progressPct: item.progressPct ?? 0,
  },
  {
    id: `${item.id}-s1e2`,
    seasonId: 's1',
    title: `${item.title} — Episode 2: Rising Action`,
    episodeNumber: 2,
    durationLabel: '24m',
    watched: false,
    progressPct: 0,
  },
  {
    id: `${item.id}-s1e3`,
    seasonId: 's1',
    title: `${item.title} — Episode 3: Finale`,
    episodeNumber: 3,
    durationLabel: '26m',
    watched: false,
    progressPct: 0,
  },
];

/** Reads valid season descriptors from an item's backend payload. */
export const readRawSeasons = (item: Readonly<Record<string, unknown>>): CatalogSeasonLike[] => {
  const raw: unknown = item['seasons'];
  if (!Array.isArray(raw)) return [];
  const seasons: CatalogSeasonLike[] = [];
  for (const entry of raw) {
    if (!isObjectLike(entry)) continue;
    const id = readRecordString(entry, 'id');
    if (!id) continue;
    seasons.push({ id, title: readRecordString(entry, 'title') || id });
  }
  return seasons;
};

/** Reads playable episode descriptors from an item's backend payload. */
export const readRawEpisodes = (item: Readonly<Record<string, unknown>>): CatalogEpisodeLike[] => {
  const raw: unknown = item['episodes'];
  if (!Array.isArray(raw)) return [];

  const episodes: CatalogEpisodeLike[] = [];
  for (const entry of raw) {
    if (!isObjectLike(entry)) continue;
    const id = readRecordString(entry, 'id');
    if (!id) continue;

    const episode: CatalogEpisodeLike = { id, title: readRecordString(entry, 'title') || id };
    const seasonId = readRecordString(entry, 'seasonId');
    if (seasonId) episode.seasonId = seasonId;

    const episodeNumber = readRecordNumber(entry, 'episodeNumber');
    if (episodeNumber !== undefined) episode.episodeNumber = episodeNumber;
    const durationLabel = readRecordString(entry, 'durationLabel');
    if (durationLabel) episode.durationLabel = durationLabel;
    const durationSec = readRecordNumber(entry, 'durationSec');
    if (durationSec !== undefined) episode.durationSec = durationSec;

    const streamUrl = readRecordString(entry, 'streamUrl');
    if (streamUrl) episode.streamUrl = streamUrl;
    const streamFormat = readRecordString(entry, 'streamFormat');
    if (streamFormat) episode.streamFormat = streamFormat;

    const watched = readRecordBoolean(entry, 'watched');
    if (watched !== undefined) episode.watched = watched;
    const progressPct = readRecordNumber(entry, 'progressPct');
    if (progressPct !== undefined) episode.progressPct = progressPct;

    episodes.push(episode);
  }
  return episodes;
};
