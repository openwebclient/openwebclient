import type { ResolvedPlaybackInfoLike } from '@openwebclient/app-kit/player';
import type { EventBus } from '@openwebclient/core';
import type { PlaybackAudioTrackDescriptor, PlaybackSubtitleTrackDescriptor } from '@openwebclient/data-types/backend';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { DeviceContext } from '@openwebclient/platform';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import {
  selectPlayerState,
  type ResolvePlaybackStreamOptions,
  type WorkbenchSampleItem,
} from '../../../shared/index.ts';
import type { RenegotiateTrackOptions } from './playerCommands.ts';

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
  const active = deps.getActivePlayingItem();
  const playerEl = deps.getPlayerEl();
  if (!active || !deps.resolvePlaybackStream) return;

  const player = deps.getPlayer();
  const curState = selectPlayerState(player);
  const wasPaused = curState.status !== 'playing';
  const rawCurrentTime = playerEl?._els?.video?.currentTime ?? curState.positionSec;
  const currentTime = typeof rawCurrentTime === 'number' && Number.isFinite(rawCurrentTime) && rawCurrentTime > 0
    ? rawCurrentTime
    : 0;

  const info = await deps.resolvePlaybackStream(active, {
    ...(opts.audioTrackId !== undefined ? { audioTrackId: opts.audioTrackId } : {}),
    ...(opts.subtitleTrackId !== undefined ? { subtitleTrackId: opts.subtitleTrackId } : {}),
    ...(currentTime > 0 ? { startTimeSec: currentTime } : {}),
  });
  if (!info) return;

  deps.onDescriptorsUpdated?.({
    ...(info.audioTrackDescriptors ? { audio: info.audioTrackDescriptors } : {}),
    ...(info.subtitleTrackDescriptors ? { subtitle: info.subtitleTrackDescriptors } : {}),
  });

  const preservedAudio = info.audioTracks?.length ? [...info.audioTracks] : [...curState.audioTracks];
  const preservedSubs = info.subtitleTracks?.length ? [...info.subtitleTracks] : [...curState.subtitleTracks];
  const streamUrl = info.streamUrl ?? active.streamUrl;
  const format = info.format ?? active.streamFormat;

  player.load(active, {
    upNextItem: curState.upNextItem,
    playbackInfo: {
      itemId: active.id,
      streamUrl,
      format,
      playMethod: info.playMethod ?? curState.playMethod,
      audioTracks: preservedAudio,
      subtitleTracks: preservedSubs,
      ...(info.assSubtitleUrl !== undefined ? { assSubtitleUrl: info.assSubtitleUrl } : {}),
      ...(info.subtitlesUrl !== undefined ? { subtitlesUrl: info.subtitlesUrl } : {}),
      ...(info.fontAttachmentUrls ? { fontAttachmentUrls: [...info.fontAttachmentUrls] } : {}),
      ...(info.skipSegments ? { skipSegments: [...info.skipSegments] } : {}),
      ...(info.trickplayCues ? { trickplayCues: [...info.trickplayCues] } : {}),
    },
  });

  if (playerEl) {
    await playerEl.loadMedia({
      streamUrl,
      format,
      deviceContext: deps.getDeviceContext?.() ?? null,
      eventBus: deps.eventBus ?? null,
      autoplay: !wasPaused,
      posterUrl: active.posterUrl ?? null,
      subtitlesText: null,
      ...(info.assSubtitleUrl !== undefined ? { assSubtitleUrl: info.assSubtitleUrl } : {}),
      ...(info.subtitlesUrl !== undefined ? { subtitlesUrl: info.subtitlesUrl } : {}),
      ...(info.fontAttachmentUrls?.length ? { fontAttachmentUrls: [...info.fontAttachmentUrls] } : {}),
      ...(info.skipSegments?.length ? { skipSegments: [...info.skipSegments] } : {}),
      audioTracks: preservedAudio,
      subtitleTracks: preservedSubs,
    });
  }

  const targetAudio = opts.audioTrack ?? curState.audioTrack;
  const targetSub = opts.subtitleTrack ?? curState.subtitleTrack;
  if (targetAudio) player.setAudioTrack(targetAudio);
  if (targetSub) player.setSubtitleTrack(targetSub);
  if (playerEl) playerEl.playerState = { ...(targetAudio ? { audioTrack: targetAudio } : {}), ...(targetSub ? { subtitleTrack: targetSub } : {}) };
  if (currentTime > 0) player.seek(currentTime);
};
