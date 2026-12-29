import type { EpisodeDrawerItem, EpisodeDrawerSeason } from '@openwebclient/data-types/player-ui';
import type { RawEpisodeLike, RawSeasonLike } from './types/index.ts';

/** Groups flat raw seasons and episodes into sorted `<sbc-episode-drawer>` season sections. */
export const buildEpisodeDrawerSeasons = (
  rawSeasons: ReadonlyArray<RawSeasonLike>,
  rawEpisodes: ReadonlyArray<RawEpisodeLike>,
): EpisodeDrawerSeason[] => {
  const bySeason = new Map<number, EpisodeDrawerItem[]>();
  const seasonLabels = new Map<number, string>();

  rawSeasons.forEach((s, idx) => {
    const num = idx + 1;
    seasonLabels.set(num, s.title || `Season ${num}`);
  });

  rawEpisodes.forEach((ep, idx) => {
    const seasonMatch = typeof ep.seasonId === 'string' ? /(\d+)/.exec(ep.seasonId) : null;
    const seasonNumber = seasonMatch ? Math.max(1, Number(seasonMatch[1])) : 1;
    const list = bySeason.get(seasonNumber) ?? [];

    list.push({
      id: ep.id,
      title: ep.title,
      seasonNumber,
      episodeNumber: ep.episodeNumber ?? idx + 1,
      ...(ep.durationLabel ? { durationLabel: ep.durationLabel } : {}),
      ...(typeof ep.progressPct === 'number' ? { progressPercent: ep.progressPct } : {}),
    });

    bySeason.set(seasonNumber, list);
  });

  return [...bySeason.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([seasonNumber, episodes]) => ({
      seasonNumber,
      label: seasonLabels.get(seasonNumber) ?? `Season ${seasonNumber}`,
      episodes,
    }));
};
