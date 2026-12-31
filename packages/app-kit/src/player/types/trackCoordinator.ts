import type {
  PlaybackAudioTrackDescriptor,
  PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import type { SkipSegment } from '@openwebclient/data-types';
import type { ResolvedPlaybackInfoLike } from './playbackAction.ts';

/** Minimal media item shape accepted by `createUniversalTrackCoordinator`. */
export type TrackCoordinatorItemLike = {
  readonly id: string;
  readonly streamUrl: string;
  readonly streamFormat: string;
  readonly posterUrl?: string;
};

/** Track re-negotiation parameters using opaque L0 track identifiers. */
export interface RenegotiateTrackOptions {
  readonly audioTrackId?: string;
  readonly subtitleTrackId?: string | null;
  readonly audioTrack?: string;
  readonly subtitleTrack?: string;
}

/** Authoritative L0 audio and subtitle descriptor sets managed by the track coordinator. */
export interface TrackCoordinatorDescriptors {
  readonly audio?: ReadonlyArray<PlaybackAudioTrackDescriptor>;
  readonly subtitle?: ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
}

/** Structural playback state snapshot read by `createUniversalTrackCoordinator`. */
export interface TrackCoordinatorStateLike {
  readonly status: string;
  readonly positionSec: number;
  readonly playMethod: string;
  readonly audioTrack: string;
  readonly audioTracks: string[];
  readonly subtitleTrack: string;
  readonly subtitleTracks: string[];
  readonly upNextItem?: Record<string, unknown> | null;
  readonly item?: { readonly skipSegments?: ReadonlyArray<SkipSegment> } | null;
}

/** Structural playback engine interface consumed by `createUniversalTrackCoordinator`. */
export interface TrackCoordinatorEngineLike<TItem extends TrackCoordinatorItemLike = TrackCoordinatorItemLike> {
  getState(): TrackCoordinatorStateLike;
  load(item: TItem, options?: unknown): unknown;
  seek(targetSec: number): unknown;
  setAudioTrack(track: string): unknown;
  setSubtitleTrack(track: string): unknown;
}

/** Structural mounted player element interface consumed by `createUniversalTrackCoordinator`. */
export interface TrackCoordinatorPlayerElementLike<TDevice = unknown, TEventBus = unknown> {
  playerState?: { audioTrack?: string; subtitleTrack?: string };
  readonly _els?: { readonly video?: { readonly currentTime?: number } } | null;
  loadMedia(options: {
    readonly streamUrl: string;
    readonly format: string;
    readonly deviceContext: TDevice | null;
    readonly eventBus: TEventBus | null;
    readonly autoplay: boolean;
    readonly posterUrl: string | null;
    readonly subtitlesText: string | null;
    readonly subtitlesUrl?: string | null;
    readonly assSubtitleUrl?: string | null;
    readonly fontAttachmentUrls?: ReadonlyArray<string>;
    readonly skipSegments?: ReadonlyArray<SkipSegment>;
    readonly audioTracks?: ReadonlyArray<string>;
    readonly subtitleTracks?: ReadonlyArray<string>;
  }): Promise<unknown>;
}

/** Options passed to `resolvePlaybackStream` during server track renegotiation. */
export interface TrackRenegotiationResolveOptions {
  readonly audioTrackId?: string;
  readonly subtitleTrackId?: string | null;
  readonly startTimeSec?: number;
}

/** Dependencies injected into `createUniversalTrackCoordinator`. */
export interface UniversalTrackCoordinatorDeps<
  TItem extends TrackCoordinatorItemLike = TrackCoordinatorItemLike,
  TDevice = unknown,
  TEventBus = unknown,
> {
  readonly getPlayer: () => TrackCoordinatorEngineLike<TItem>;
  readonly getActivePlayingItem?: () => TItem | null;
  readonly getPlayerEl?: () => TrackCoordinatorPlayerElementLike<TDevice, TEventBus> | null;
  readonly getDeviceContext?: () => TDevice;
  readonly eventBus?: TEventBus;
  readonly initialAudioDescriptors?: ReadonlyArray<PlaybackAudioTrackDescriptor>;
  readonly initialSubtitleDescriptors?: ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
  readonly loadSidecarSubtitle?: (descriptor: PlaybackSubtitleTrackDescriptor | null) => Promise<void>;
  readonly resolvePlaybackStream?: (
    item: TItem,
    options?: TrackRenegotiationResolveOptions,
  ) => Promise<ResolvedPlaybackInfoLike | null>;
  readonly renegotiateTrack?: (opts: RenegotiateTrackOptions) => Promise<void>;
  readonly onDescriptorsUpdated?: (next: TrackCoordinatorDescriptors) => void;
}

/** Stateful track-switching and renegotiation coordinator returned by `createUniversalTrackCoordinator`. */
export interface UniversalTrackCoordinator {
  getAudioTrackDescriptors(): ReadonlyArray<PlaybackAudioTrackDescriptor>;
  getSubtitleTrackDescriptors(): ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
  setDescriptors(next: TrackCoordinatorDescriptors): void;
  resolveAudioTrackLabels(driverTracks?: ReadonlyArray<string>): string[];
  resolveSubtitleTrackLabels(driverTracks?: ReadonlyArray<string>): string[];
  switchAudioTrack(label: string): Promise<void>;
  switchSubtitleTrack(label: string): Promise<void>;
  renegotiate(opts: RenegotiateTrackOptions): Promise<void>;
}
