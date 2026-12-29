import type { JsonHttpRequest } from '@openwebclient/data-types/backend';

const TICKS_PER_SECOND = 10_000_000;

const toTicks = (positionSec: number | undefined): number => {
  return Math.round((positionSec || 0) * TICKS_PER_SECOND);
};

/** PlayState start payload accepted by `reportPlaybackStart`. */
export interface PlaybackStartInput {
  itemId: string;
  mediaSourceId?: string;
  playSessionId?: string | null;
  positionSec?: number;
  isPaused?: boolean;
  isMuted?: boolean;
  volumeLevel?: number;
  playMethod?: 'DirectPlay' | 'DirectStream' | 'Transcode';
  audioStreamIndex?: number;
  subtitleStreamIndex?: number;
}

/** PlayState progress payload accepted by `reportPlaybackProgress`. */
export interface PlaybackProgressInput extends PlaybackStartInput {
  state?: string;
  eventName?: string;
}

/** PlayState stop payload accepted by `reportPlaybackStopped`. */
export interface PlaybackStoppedInput {
  itemId: string;
  mediaSourceId?: string;
  playSessionId?: string | null;
  positionSec?: number;
}

/** Creates PlayState lifecycle reporting methods for `/Sessions/Playing*` endpoints. */
export const createJellyfinPlayStateReporter = (request: JsonHttpRequest) => {
  const reportPlaybackStart = async ({
    itemId,
    mediaSourceId,
    playSessionId,
    positionSec = 0,
    isPaused = false,
    isMuted = false,
    volumeLevel,
    playMethod,
    audioStreamIndex,
    subtitleStreamIndex,
  }: PlaybackStartInput) => {
    return request('POST', '/Sessions/Playing', {
      body: {
        ItemId: itemId,
        ...(mediaSourceId ? { MediaSourceId: mediaSourceId } : {}),
        PlaySessionId: playSessionId ?? null,
        PositionTicks: toTicks(positionSec),
        IsPaused: isPaused,
        IsMuted: isMuted,
        ...(volumeLevel !== undefined ? { VolumeLevel: volumeLevel } : {}),
        ...(playMethod ? { PlayMethod: playMethod } : {}),
        ...(audioStreamIndex !== undefined ? { AudioStreamIndex: audioStreamIndex } : {}),
        ...(subtitleStreamIndex !== undefined ? { SubtitleStreamIndex: subtitleStreamIndex } : {}),
      },
    });
  };

  const reportPlaybackProgress = async ({
    itemId,
    positionSec,
    state: playState,
    isPaused,
    playSessionId,
    mediaSourceId,
    eventName = 'TimeUpdate',
    isMuted = false,
    volumeLevel,
    audioStreamIndex,
    subtitleStreamIndex,
  }: PlaybackProgressInput) => {
    const paused = isPaused ?? playState === 'paused';
    return request('POST', '/Sessions/Playing/Progress', {
      body: {
        ItemId: itemId,
        ...(mediaSourceId ? { MediaSourceId: mediaSourceId } : {}),
        PlaySessionId: playSessionId ?? null,
        PositionTicks: toTicks(positionSec),
        IsPaused: paused,
        IsMuted: isMuted,
        EventName: eventName,
        ...(volumeLevel !== undefined ? { VolumeLevel: volumeLevel } : {}),
        ...(audioStreamIndex !== undefined ? { AudioStreamIndex: audioStreamIndex } : {}),
        ...(subtitleStreamIndex !== undefined ? { SubtitleStreamIndex: subtitleStreamIndex } : {}),
      },
    });
  };

  const reportPlaybackStopped = async ({ itemId, positionSec, playSessionId, mediaSourceId }: PlaybackStoppedInput) => {
    return request('POST', '/Sessions/Playing/Stopped', {
      body: {
        ItemId: itemId,
        ...(mediaSourceId ? { MediaSourceId: mediaSourceId } : {}),
        PlaySessionId: playSessionId ?? null,
        PositionTicks: toTicks(positionSec),
      },
    });
  };

  return {
    reportPlaybackStart,
    reportPlaybackProgress,
    reportPlaybackStopped,
    reportProgress: reportPlaybackProgress,
    stopPlayback: reportPlaybackStopped,
  };
};
