import {
  buildSeriesEpisodes,
  readRawEpisodes,
  readRawSeasons,
} from '../catalog/index.ts';
import type {
  EpisodeDrawerItem,
  EpisodeDrawerSeason,
  PlaybackEngine,
  SbcEpisodeDrawer,
  SbcVideoPlayer,
} from '#src/index.js';
import {
  selectPlayerUpNext,
  type WorkbenchSampleItem,
} from '../../shared/index.ts';

const boundDrawers = new WeakSet<object>();

function buildDrawerSeasons(item: WorkbenchSampleItem): EpisodeDrawerSeason[] {
  const rawSeasons = readRawSeasons(item);
  const rawEpisodes = readRawEpisodes(item);
  const sourceEpisodes = rawEpisodes.length > 0 ? rawEpisodes : buildSeriesEpisodes(item);

  const bySeason = new Map<number, EpisodeDrawerItem[]>();
  const seasonLabels = new Map<number, string>();

  rawSeasons.forEach((s, idx) => {
    const num = idx + 1;
    seasonLabels.set(num, s.title || `Season ${num}`);
  });

  sourceEpisodes.forEach((ep, idx) => {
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
}

/** Syncs `SbcVideoPlayer.nextEpisodeItem` and `<sbc-episode-drawer>` on the workbench player route. */
export function syncWorkbenchPlayerParity(
  mounted: SbcVideoPlayer | null,
  player: PlaybackEngine,
  displayItem: WorkbenchSampleItem | null | undefined,
): void {
  if (mounted) {
    const upNext = selectPlayerUpNext(player);
    mounted.nextEpisodeItem = upNext
      ? { id: upNext.id, title: upNext.title, ...(upNext.posterUrl ? { thumbnailUrl: upNext.posterUrl } : {}) }
      : null;
  }

  if (typeof document === 'undefined' || !displayItem) return;
  const drawerHolder: object = { el: document.getElementById('episode-drawer') };
  const drawer: SbcEpisodeDrawer | null = Reflect.get(drawerHolder, 'el');
  const btn = document.getElementById('btn-episodes-drawer');
  if (!drawer) return;

  const seasons = buildDrawerSeasons(displayItem);
  drawer.seasons = seasons;
  drawer.activeSeasonNumber = seasons[0]?.seasonNumber ?? 1;
  drawer.currentEpisodeId = displayItem.id;

  if (boundDrawers.has(drawer)) return;
  boundDrawers.add(drawer);

  btn?.addEventListener('click', () => { drawer.open = true; });
  drawer.addEventListener('sbc-episode-select', (ev) => {
    const detail: unknown = Reflect.get(ev, 'detail');
    const ep: unknown = detail && typeof detail === 'object' ? Reflect.get(detail, 'episode') : null;
    if (!ep || typeof ep !== 'object') return;
    drawer.open = false;
    document.dispatchEvent(new CustomEvent('sbc-select-episode', { detail: { item: displayItem, episode: ep } }));
  });
}
