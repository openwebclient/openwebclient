import {
  createUniversalTrackCoordinator,
  type RenegotiateTrackOptions,
  type ResolvedPlaybackInfoLike,
} from '@openwebclient/app-kit/player';
import type { EventBus } from '@openwebclient/core';
import type { PlaybackAudioTrackDescriptor, PlaybackSubtitleTrackDescriptor } from '@openwebclient/data-types/backend';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { DeviceContext } from '@openwebclient/platform';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import type { ResolvePlaybackStreamOptions, WorkbenchSampleItem } from '../../../shared/index.ts';

/** Dependencies for re-negotiating a live playback session when switching server-side audio/subtitle tracks. */
export interface TrackRenegotiatorDeps {
  readonly getActivePlayingItem: () => WorkbenchSampleItem | null;
  readonly getPlayer: () => PlaybackEngine;
  readonly getPlayerEl: () => SbcVideoPlayer | null;
  readonly getDeviceContext?: () => Pick<DeviceContext, 'playbackProfile'> | null;
  readonly eventBus?: EventBus;
  readonly resolvePlaybackStream?: (
    item: WorkbenchSampleItem,
    options?: ResolvePlaybackStreamOptions,
  ) => Promise<ResolvedPlaybackInfoLike | null>;
  readonly onDescriptorsUpdated?: (next: {
    audio?: ReadonlyArray<PlaybackAudioTrackDescriptor>;
    subtitle?: ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
  }) => void;
}

/** Re-negotiates the active stream when switching server-side audio/subtitle tracks, preserving playhead & pause state. */
export const renegotiatePlaybackTrack = async (
  deps: TrackRenegotiatorDeps,
  opts: RenegotiateTrackOptions,
): Promise<void> => {
  const coordinator = createUniversalTrackCoordinator<WorkbenchSampleItem, Pick<DeviceContext, 'playbackProfile'> | null, EventBus>({
    getActivePlayingItem: deps.getActivePlayingItem,
    getPlayer: deps.getPlayer,
    getPlayerEl: deps.getPlayerEl,
    ...(deps.getDeviceContext ? { getDeviceContext: deps.getDeviceContext } : {}),
    ...(deps.eventBus ? { eventBus: deps.eventBus } : {}),
    ...(deps.resolvePlaybackStream ? { resolvePlaybackStream: deps.resolvePlaybackStream } : {}),
    ...(deps.onDescriptorsUpdated ? { onDescriptorsUpdated: deps.onDescriptorsUpdated } : {}),
  });
  await coordinator.renegotiate(opts);
};
