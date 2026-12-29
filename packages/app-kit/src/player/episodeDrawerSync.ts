import { buildEpisodeDrawerSeasons } from './episodeDrawerMapper.ts';
import type { RawEpisodeLike, RawSeasonLike } from './types/index.ts';

/** Structural player target accepting `nextEpisodeItem` without importing `@openwebclient/ui-player`. */
export interface PlayerUpNextTargetLike {
  nextEpisodeItem: { id?: string; title: string; thumbnailUrl?: string } | null;
}

/** Structural episode drawer element interface decoupled from `@openwebclient/ui-player-chrome`. */
export interface EpisodeDrawerElementLike {
  seasons: unknown;
  activeSeasonNumber: number;
  currentEpisodeId: string | null;
  open: boolean;
  addEventListener(type: string, listener: (ev: Event) => void): void;
}

/** Structural button element controlling drawer visibility and click opening. */
export interface EpisodeDrawerButtonLike {
  hidden: boolean;
  addEventListener(type: string, listener: () => void): void;
}

/** Structural item metadata evaluated by `syncPlayerEpisodeDrawer`. */
export interface EpisodicDisplayItemLike {
  readonly id: string;
  readonly kind?: string;
}

/** Options passed to `syncPlayerEpisodeDrawer`. */
export interface SyncPlayerEpisodeDrawerOptions<TItem extends EpisodicDisplayItemLike = EpisodicDisplayItemLike> {
  readonly mounted: PlayerUpNextTargetLike | null;
  readonly upNext: { readonly id: string; readonly title: string; readonly posterUrl?: string } | null;
  readonly displayItem: TItem | null | undefined;
  readonly drawer: EpisodeDrawerElementLike | null;
  readonly episodesButton?: EpisodeDrawerButtonLike | null;
  readonly readRawSeasons: (item: TItem) => ReadonlyArray<RawSeasonLike>;
  readonly readRawEpisodes: (item: TItem) => ReadonlyArray<RawEpisodeLike>;
  readonly buildFallbackEpisodes?: (item: TItem) => ReadonlyArray<RawEpisodeLike>;
  readonly onSelectEpisode?: (item: TItem, episode: unknown) => void;
}

interface BoundDrawerState {
  onSelect: (episode: unknown) => void;
}

const boundDrawers = new WeakMap<EpisodeDrawerElementLike, BoundDrawerState>();

/** Syncs `nextEpisodeItem`, episodes button visibility, and `<sbc-episode-drawer>` seasons/selection. */
export const syncPlayerEpisodeDrawer = <TItem extends EpisodicDisplayItemLike = EpisodicDisplayItemLike>(
  options: SyncPlayerEpisodeDrawerOptions<TItem>,
): void => {
  const { mounted, upNext, displayItem, drawer, episodesButton } = options;

  if (mounted) {
    mounted.nextEpisodeItem = upNext
      ? { id: upNext.id, title: upNext.title, ...(upNext.posterUrl ? { thumbnailUrl: upNext.posterUrl } : {}) }
      : null;
  }

  if (!displayItem || !drawer) return;

  const rawSeasons = options.readRawSeasons(displayItem);
  const rawEpisodes = options.readRawEpisodes(displayItem);
  const isEpisodic = displayItem.kind === 'series' || rawEpisodes.length > 1 || rawSeasons.length > 1;
  if (episodesButton) episodesButton.hidden = !isEpisodic;
  if (!isEpisodic) drawer.open = false;

  const sourceEpisodes =
    rawEpisodes.length > 0 ? rawEpisodes : options.buildFallbackEpisodes ? options.buildFallbackEpisodes(displayItem) : [];
  const seasons = buildEpisodeDrawerSeasons(rawSeasons, sourceEpisodes);

  drawer.seasons = seasons;
  drawer.activeSeasonNumber = seasons[0]?.seasonNumber ?? 1;
  drawer.currentEpisodeId = displayItem.id;

  const existing = boundDrawers.get(drawer);
  boundDrawers.set(drawer, {
    onSelect: (episode) => {
      options.onSelectEpisode?.(displayItem, episode);
    },
  });
  if (existing) return;

  episodesButton?.addEventListener('click', () => {
    drawer.open = true;
  });
  drawer.addEventListener('sbc-episode-select', (ev) => {
    const detail: unknown = Reflect.get(ev, 'detail');
    const ep: unknown = detail && typeof detail === 'object' ? Reflect.get(detail, 'episode') : null;
    if (!ep || typeof ep !== 'object') return;
    drawer.open = false;
    boundDrawers.get(drawer)?.onSelect(ep);
  });
};
