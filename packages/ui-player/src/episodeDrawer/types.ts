/** Single playable episode entry displayed inside `<sbc-episode-drawer>`. */
export interface EpisodeDrawerItem {
  id: string;
  title: string;
  seasonNumber: number;
  episodeNumber: number;
  durationLabel?: string | undefined;
  summary?: string | undefined;
  thumbnailUrl?: string | undefined;
  progressPercent?: number | undefined;
}

/** Season grouping containing ordered episode entries for `<sbc-episode-drawer>`. */
export interface EpisodeDrawerSeason {
  seasonNumber: number;
  label: string;
  episodes: ReadonlyArray<EpisodeDrawerItem>;
}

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
