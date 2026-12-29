import type { ContentEpisodeLike, ContentSeasonLike } from '@openwebclient/ui-catalog';
import { isObjectLike, readRecordBoolean, readRecordNumber, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import type { WorkbenchSampleItem } from './sampleItems.ts';

/** Builds deterministic fallback episodes when a series has no backend episode list. */
export const buildSeriesEpisodes = (item: WorkbenchSampleItem): ContentEpisodeLike[] => {
  return [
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
};

/** Reads valid season descriptors from a sample item's backend payload. */
export const readRawSeasons = (item: WorkbenchSampleItem): ContentSeasonLike[] => {
  const raw: unknown = item['seasons'];
  if (!Array.isArray(raw)) return [];
  const seasons: ContentSeasonLike[] = [];
  for (const entry of raw) {
    if (!isObjectLike(entry)) continue;
    const id = readRecordString(entry, 'id');
    if (!id) continue;
    seasons.push({ id, title: readRecordString(entry, 'title') || id });
  }
  return seasons;
};

/** Reads playable episode descriptors from a sample item's backend payload. */
export const readRawEpisodes = (item: WorkbenchSampleItem): ContentEpisodeLike[] => {
  const raw: unknown = item['episodes'];
  if (!Array.isArray(raw)) return [];

  const episodes: ContentEpisodeLike[] = [];
  for (const entry of raw) {
    if (!isObjectLike(entry)) continue;
    const id = readRecordString(entry, 'id');
    if (!id) continue;

    const episode: ContentEpisodeLike = { id, title: readRecordString(entry, 'title') || id };
    const seasonId = readRecordString(entry, 'seasonId');
    if (seasonId) episode.seasonId = seasonId;

    const episodeNumber = readRecordNumber(entry, 'episodeNumber');
    if (episodeNumber !== undefined) episode.episodeNumber = episodeNumber;
    const durationLabel = readRecordString(entry, 'durationLabel');
    if (durationLabel) episode.durationLabel = durationLabel;
    const durationSec = readRecordNumber(entry, 'durationSec');
    if (durationSec !== undefined) episode.durationSec = durationSec;

    const streamUrl = readRecordString(entry, 'streamUrl');
    if (streamUrl) episode['streamUrl'] = streamUrl;
    const streamFormat = readRecordString(entry, 'streamFormat');
    if (streamFormat) episode['streamFormat'] = streamFormat;

    const watched = readRecordBoolean(entry, 'watched');
    if (watched !== undefined) episode.watched = watched;
    const progressPct = readRecordNumber(entry, 'progressPct');
    if (progressPct !== undefined) episode.progressPct = progressPct;

    episodes.push(episode);
  }
  return episodes;
};
