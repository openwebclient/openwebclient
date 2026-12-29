import { buildEpisodeDrawerSeasons } from '@openwebclient/app-kit/player';
import {
  buildSeriesEpisodes,
  readRawEpisodes,
  readRawSeasons,
} from '../catalog/index.ts';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import type { SbcEpisodeDrawer } from '@openwebclient/ui-player-chrome';
import {
  selectPlayerUpNext,
  type WorkbenchSampleItem,
} from '../../shared/index.ts';

const boundDrawers = new WeakSet<object>();

/** Syncs `SbcVideoPlayer.nextEpisodeItem` and `<sbc-episode-drawer>` on the workbench player route. */
export const syncWorkbenchPlayerParity = (
  mounted: SbcVideoPlayer | null,
  player: PlaybackEngine,
  displayItem: WorkbenchSampleItem | null | undefined,
): void => {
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

  const rawSeasons = readRawSeasons(displayItem);
  const rawEpisodes = readRawEpisodes(displayItem);
  const isEpisodic = displayItem.kind === 'series' || rawEpisodes.length > 1 || rawSeasons.length > 1;
  if (btn) btn.hidden = !isEpisodic;
  if (!isEpisodic) drawer.open = false;

  const sourceEpisodes = rawEpisodes.length > 0 ? rawEpisodes : buildSeriesEpisodes(displayItem);
  const seasons = buildEpisodeDrawerSeasons(rawSeasons, sourceEpisodes);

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
};
