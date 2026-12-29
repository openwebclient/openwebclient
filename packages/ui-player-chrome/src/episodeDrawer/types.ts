import type { EpisodeDrawerItem, EpisodeDrawerSeason } from '@openwebclient/data-types/player-ui';

export type { EpisodeDrawerItem, EpisodeDrawerSeason };

/** Full controlled state snapshot for `<sbc-episode-drawer>`. */
export interface EpisodeDrawerState {
  open: boolean;
  seasons: ReadonlyArray<EpisodeDrawerSeason>;
  activeSeasonNumber: number;
  currentEpisodeId: string | null;
  loading: boolean;
  errorMessage: string | null;
}

/** Event detail payload emitted with `'sbc-episode-select'`. */
export interface EpisodeSelectEventDetail {
  episodeId: string;
  seasonNumber: number;
  episode: EpisodeDrawerItem;
}

/** Event detail payload emitted with `'sbc-season-change'`. */
export interface SeasonChangeEventDetail {
  seasonNumber: number;
}

/** Event detail payload emitted with `'sbc-drawer-close'`. */
export interface EpisodeDrawerCloseDetail {
  reason: 'escape' | 'backdrop' | 'button';
}
