import type {
  PlaybackAudioTrackDescriptor,
  PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import type { ResolvedPlaybackInfoLike } from './playbackAction.ts';
import type {
  TrackCoordinatorDescriptors,
  TrackCoordinatorEngineLike,
  TrackCoordinatorItemLike,
  TrackCoordinatorPlayerElementLike,
  TrackRenegotiationResolveOptions,
  UniversalTrackCoordinator,
} from './trackCoordinator.ts';

/** Track kind accepted by `PlayerTrackBridge.switchTrack`. */
export type PlayerTrackKind = 'subtitle' | 'audio';

/** Normalized sidecar subtitle routing payload emitted for `.ass`/`.ssa` vs `.vtt` tracks or clearing. */
export interface PlayerSidecarSubtitleRoute {
  readonly assSubtitleUrl: string | null;
  readonly subtitlesUrl: string | null;
  readonly subtitleFallbackUrls: ReadonlyArray<string>;
  readonly descriptor: PlaybackSubtitleTrackDescriptor | null;
}

/** Structural player element interface extended with optional sidecar subtitle loading. */
export interface PlayerTrackBridgeElementLike<TDevice = unknown, TEventBus = unknown>
  extends TrackCoordinatorPlayerElementLike<TDevice, TEventBus> {
  loadSidecarSubtitle?(route: PlayerSidecarSubtitleRoute): Promise<void> | void;
}

/** Server track renegotiation options enriched with stream indices and memory-mode hints. */
export interface PlayerTrackRenegotiationOptions extends TrackRenegotiationResolveOptions {
  readonly audioStreamIndex?: number;
  readonly subtitleStreamIndex?: number;
  readonly lowMemoryMode?: boolean;
}

/** Mixed descriptor and/or string track input accepted by `PlayerTrackBridge.setTracks`. */
export interface PlayerTrackBridgeTrackInput {
  readonly audioTrackDescriptors?: ReadonlyArray<PlaybackAudioTrackDescriptor | string>;
  readonly subtitleTrackDescriptors?: ReadonlyArray<PlaybackSubtitleTrackDescriptor | string>;
  readonly audioTracks?: ReadonlyArray<PlaybackAudioTrackDescriptor | string>;
  readonly subtitleTracks?: ReadonlyArray<PlaybackSubtitleTrackDescriptor | string>;
}

/** Dependencies injected into `createPlayerTrackBridge`. */
export interface PlayerTrackBridgeDeps<
  TItem extends TrackCoordinatorItemLike = TrackCoordinatorItemLike,
  TDevice = unknown,
  TEventBus = unknown,
> {
  readonly getPlayer: () => TrackCoordinatorEngineLike<TItem>;
  readonly getActivePlayingItem?: () => TItem | null;
  readonly getPlayerEl?: () => PlayerTrackBridgeElementLike<TDevice, TEventBus> | null;
  readonly getDeviceContext?: () => TDevice;
  readonly eventBus?: TEventBus;
  readonly initialAudioDescriptors?: ReadonlyArray<PlaybackAudioTrackDescriptor | string>;
  readonly initialSubtitleDescriptors?: ReadonlyArray<PlaybackSubtitleTrackDescriptor | string>;
  readonly audioTracks?: ReadonlyArray<PlaybackAudioTrackDescriptor | string>;
  readonly subtitleTracks?: ReadonlyArray<PlaybackSubtitleTrackDescriptor | string>;
  readonly lowMemoryMode?: boolean;
  readonly getLowMemoryMode?: () => boolean;
  readonly onSidecarSubtitle?: (route: PlayerSidecarSubtitleRoute) => Promise<void> | void;
  readonly resolvePlaybackStream?: (
    item: TItem,
    options?: PlayerTrackRenegotiationOptions,
  ) => Promise<ResolvedPlaybackInfoLike | null>;
  readonly onDescriptorsUpdated?: (next: TrackCoordinatorDescriptors) => void;
}

/** High-level track-switching bridge wrapping `createUniversalTrackCoordinator`. */
export interface PlayerTrackBridge {
  readonly coordinator: UniversalTrackCoordinator;
  switchTrack(kind: PlayerTrackKind, trackIdOrLabel: string | number): Promise<void>;
  setTracks(next: PlayerTrackBridgeTrackInput): void;
  getAudioTrackDescriptors(): ReadonlyArray<PlaybackAudioTrackDescriptor>;
  getSubtitleTrackDescriptors(): ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
}
