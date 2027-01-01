import type { ProfileRecord } from '@openwebclient/data-types/backend';
import type { ResolvedPlaybackInfoLike } from '@openwebclient/app-kit/player';
import type { ContentEpisodeLike, ContentSeasonLike } from '@openwebclient/ui-catalog';
import type { WorkbenchSampleItem } from './catalog.ts';
import type { WorkbenchBackendFlavor } from '../enums.ts';

/** Contract-derived home rail projected from the active backend's home feed or libraries. */
export interface WorkbenchHomeRail {
  readonly id: string;
  readonly title: string;
  readonly kind: 'continue' | 'next-up' | 'rail' | 'library';
  readonly items: ReadonlyArray<WorkbenchSampleItem>;
}

/** Hydrated series metadata, seasons, episodes, and featured Next-Up episode. */
export interface WorkbenchSeriesDetailsPayload {
  readonly seriesItem: WorkbenchSampleItem;
  readonly seasons: ReadonlyArray<ContentSeasonLike>;
  readonly episodes: ReadonlyArray<ContentEpisodeLike & { seasonNumber?: number; streamUrl?: string; streamFormat?: WorkbenchSampleItem['streamFormat']; durationSec?: number }>;
  readonly featuredEpisode: (ContentEpisodeLike & { seasonNumber?: number; streamUrl?: string; streamFormat?: WorkbenchSampleItem['streamFormat']; durationSec?: number }) | null;
}

/** Optional L0 track and resume overrides when resolving or re-negotiating a playback stream. */
export interface ResolvePlaybackStreamOptions {
  readonly audioTrackId?: string;
  readonly subtitleTrackId?: string | null;
  readonly startTimeSec?: number;
}

/** Resolved catalog, profile, and metadata snapshot loaded from the active workbench DI backend. */
export interface WorkbenchBackendSnapshot {
  readonly flavor: WorkbenchBackendFlavor;
  readonly backendId: string;
  readonly label: string;
  readonly items: ReadonlyArray<WorkbenchSampleItem>;
  readonly profiles: ReadonlyArray<ProfileRecord>;
  readonly capabilitiesSummary: string;
  readonly heroItem?: WorkbenchSampleItem | null;
  readonly homeRails?: ReadonlyArray<WorkbenchHomeRail>;
  readonly libraries?: ReadonlyArray<{ readonly id: string; readonly name: string; readonly kind: string }>;
  readonly mixedContentOrigin?: string | null;
  readonly resolvePlaybackStream?: (
    item: WorkbenchSampleItem,
    options?: ResolvePlaybackStreamOptions,
  ) => Promise<ResolvedPlaybackInfoLike | null>;
  readonly loadSeriesDetails?: (seriesId: string, preferredEpisodeId?: string) => Promise<WorkbenchSeriesDetailsPayload | null>;
  readonly resolveNextEpisode?: (item: WorkbenchSampleItem) => Promise<WorkbenchSampleItem | null>;
}
