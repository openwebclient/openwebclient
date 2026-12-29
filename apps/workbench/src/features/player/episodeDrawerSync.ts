import { syncPlayerEpisodeDrawer } from '@openwebclient/app-kit/player';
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

/** Syncs `SbcVideoPlayer.nextEpisodeItem` and `<sbc-episode-drawer>` on the workbench player route. */
export const syncWorkbenchPlayerParity = (
  mounted: SbcVideoPlayer | null,
  player: PlaybackEngine,
  displayItem: WorkbenchSampleItem | null | undefined,
): void => {
  const upNext = mounted ? selectPlayerUpNext(player) : null;
  const drawerHolder: object = {
    el: typeof document !== 'undefined' ? document.getElementById('episode-drawer') : null,
  };
  const drawer: SbcEpisodeDrawer | null = Reflect.get(drawerHolder, 'el');
  const btn = typeof document !== 'undefined' ? document.getElementById('btn-episodes-drawer') : null;

  syncPlayerEpisodeDrawer({
    mounted,
    upNext: upNext ? { id: upNext.id, title: upNext.title, ...(upNext.posterUrl ? { posterUrl: upNext.posterUrl } : {}) } : null,
    displayItem,
    drawer,
    episodesButton: btn,
    readRawSeasons,
    readRawEpisodes,
    buildFallbackEpisodes: buildSeriesEpisodes,
    onSelectEpisode: (item, episode) => {
      if (typeof document === 'undefined') return;
      document.dispatchEvent(new CustomEvent('sbc-select-episode', { detail: { item, episode } }));
    },
  });
};
