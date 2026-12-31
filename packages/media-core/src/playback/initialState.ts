import type { DeviceContext } from '@openwebclient/data-types/device';
import { PLAY_METHOD, PLAYBACK_STATUS } from '@openwebclient/data-types/player';
import type { PlaybackState, TrickplayCue } from '../types/index.ts';

export const createTrickplayIndex = (cues: ReadonlyArray<TrickplayCue> = []) => {
  const sorted = [...cues].sort((a, b) => a.startSec - b.startSec);

  const getThumbnailAt = (positionSec: number): TrickplayCue | null => {
    for (const cue of sorted) {
      if (positionSec >= cue.startSec && positionSec < cue.endSec) {
        return cue;
      }
    }
    return null;
  };

  return Object.freeze({ cues: sorted, getThumbnailAt });
};

export const createInitialPlaybackState = (
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null,
): PlaybackState => {
  const profile = deviceContext?.playbackProfile || {
    maxBitrateKbps: 12000,
    bufferGoalSec: 20,
    gapJumpToleranceSec: 0.4,
    lowMemoryMode: false,
    drmSystems: ['com.widevine.alpha'],
  };

  return {
    status: PLAYBACK_STATUS.IDLE,
    item: null,
    positionSec: 0,
    durationSec: 0,
    playbackRate: 1,
    playMethod: PLAY_METHOD.DIRECT_STREAM,
    streamUrl: null,
    audioTrack: 'en-US',
    audioTracks: ['en-US'],
    subtitleTrack: 'off',
    subtitleTracks: ['off', 'en-US'],
    subtitleStyle: {
      fontSize: 'medium',
      backgroundOpacity: 0.75,
      edgeStyle: 'drop-shadow',
    },
    isLive: false,
    activeSkipSegment: null,
    activeAdBreak: null,
    upNextItem: null,
    upNextCountdownSec: 0,
    activeStreams: 0,
    hardwareConfig: {
      maxBitrateKbps: profile.maxBitrateKbps,
      bufferGoalSec: profile.bufferGoalSec,
      gapJumpToleranceSec: profile.gapJumpToleranceSec,
      lowMemoryMode: profile.lowMemoryMode,
      preferredDrm: profile.drmSystems?.[0] ?? null,
    },
  };
};
