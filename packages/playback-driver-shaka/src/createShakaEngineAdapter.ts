import type { EventBus } from '@openwebclient/data-types/runtime';
import type { VideoCapabilityProfile } from '@openwebclient/data-types/device';
import { PLAYER_EVENT, type DrmConfigInput, type StreamAdapterLike, type VideoElementLike } from '@openwebclient/data-types/player';
import {
  buildShakaConfig,
  resolveShakaModule,
  type ShakaModuleLike,
  type ShakaPlayerInstanceLike,
} from './buildShakaConfig.ts';
import { DEFAULT_STREAM_LOAD_TIMEOUT_MS, withStreamLoadTimeout } from '@openwebclient/playback-core';
import { resolveMediaElementSource } from './mediaElementSource.ts';
import { applyShakaQualityCeiling, readShakaQualityLevels } from './qualityHelpers.ts';
import {
  emitShakaErrorEvent,
  readShakaAudioLanguages,
  selectShakaAudioLanguage,
  selectShakaTextTrack,
} from './trackHelpers.ts';

let polyfillsInstalled = false;

/** Dependency injection options for attaching a Shaka Player adapter to a video element. */
export interface CreateShakaAdapterOptions {
  videoElement?: VideoElementLike;
  streamUrl?: string;
  profile?: Partial<VideoCapabilityProfile>;
  drm?: DrmConfigInput | null;
  shakaModule?: ShakaModuleLike | null;
  eventBus?: EventBus | null;
  loadTimeoutMs?: number;
}

const destroyPlayerQuietly = async (player: ShakaPlayerInstanceLike): Promise<void> => {
  if (typeof player.destroy !== 'function') return;
  try {
    await player.destroy();
  } catch {
    /* rfc-allow RFC-001-NO-EMPTY-CATCH: cleanup must preserve the original attach/load failure */
  }
};

export const createShakaEngineAdapter = async ({
  videoElement,
  streamUrl,
  profile = {},
  drm = null,
  shakaModule = null,
  eventBus = null,
  loadTimeoutMs = DEFAULT_STREAM_LOAD_TIMEOUT_MS,
}: CreateShakaAdapterOptions = {}): Promise<
  StreamAdapterLike & { engine: 'shaka'; player: ShakaPlayerInstanceLike; config: Record<string, unknown> }
> => {
  if (!videoElement) throw new Error('createShakaEngineAdapter requires a videoElement.');
  if (!streamUrl) throw new Error('createShakaEngineAdapter requires a streamUrl.');

  const shaka = await resolveShakaModule(shakaModule);
  if (!shaka || typeof shaka.Player !== 'function') {
    throw new Error('Shaka Player library is not loaded in this environment.');
  }

  if (!polyfillsInstalled && typeof shaka.polyfill?.installAll === 'function') {
    shaka.polyfill.installAll();
    polyfillsInstalled = true;
  }

  if (typeof shaka.Player.isBrowserSupported === 'function' && !shaka.Player.isBrowserSupported()) {
    throw new Error('Shaka Player MSE is not supported in this browser.');
  }

  const mediaElement = resolveMediaElementSource(videoElement);
  let player: ShakaPlayerInstanceLike;
  if (typeof shaka.Player.prototype?.attach === 'function') {
    const candidate = new shaka.Player();
    try {
      await withStreamLoadTimeout(Promise.resolve(candidate.attach?.(mediaElement)), loadTimeoutMs);
    } catch (error: unknown) {
      void destroyPlayerQuietly(candidate);
      throw error;
    }
    player = candidate;
  } else {
    player = new shaka.Player(mediaElement);
  }

  const shakaConfig = buildShakaConfig(profile, drm);
  if (typeof player.configure === 'function') player.configure(shakaConfig);

  const onError = (ev: unknown): void => emitShakaErrorEvent(eventBus, ev);

  const onAdaptation = (): void => {
    if (eventBus && typeof player.getVariantTracks === 'function') {
      const active = player.getVariantTracks().find((t) => t.active);
      if (active) {
        const payload = { height: active.height, bandwidth: active.bandwidth, videoCodec: active.videoCodec };
        eventBus.emit(PLAYER_EVENT.ABR_SWITCH, payload);
        eventBus.emit('playback:bitrate-changed', payload);
      }
    }
  };

  const onTracksChanged = (): void => {
    if (!eventBus) return;
    eventBus.emit(PLAYER_EVENT.TRACKS_CHANGED, {
      audioLanguages: readShakaAudioLanguages(player),
      textTracks: typeof player.getTextTracks === 'function' ? player.getTextTracks() : [],
    });
  };

  player.addEventListener?.('error', onError);
  player.addEventListener?.('adaptation', onAdaptation);
  player.addEventListener?.('trackschanged', onTracksChanged);
  player.addEventListener?.('textchanged', onTracksChanged);
  try {
    await withStreamLoadTimeout(player.load(streamUrl), loadTimeoutMs);
  } catch (error: unknown) {
    void destroyPlayerQuietly(player);
    throw error;
  }

  return Object.freeze({
    engine: 'shaka' as const,
    player,
    config: shakaConfig,
    isLive: () => (typeof player.isLive === 'function' ? Boolean(player.isLive()) : false),
    getSeekRange: (): { start: number; end: number } | null => {
      if (typeof player.seekRange !== 'function') return null;
      const range = player.seekRange();
      if (!range || !Number.isFinite(range.start) || !Number.isFinite(range.end) || range.end <= range.start) return null;
      return { start: Math.max(0, range.start), end: range.end };
    },
    getAudioLanguages: () => readShakaAudioLanguages(player),
    selectAudioLanguage: (lang: string) => selectShakaAudioLanguage(player, lang),
    getTextTracks: () => (typeof player.getTextTracks === 'function' ? player.getTextTracks() : []),
    selectTextTrack: (lang: string) => selectShakaTextTrack(player, lang),
    getQualityLevels: () => readShakaQualityLevels(player),
    setQualityCeiling: (maxHeight: number | null) => applyShakaQualityCeiling(player, maxHeight),
    getStats: () => (typeof player.getStats === 'function' ? player.getStats() : null),
    async destroy() {
      player.removeEventListener?.('error', onError);
      player.removeEventListener?.('adaptation', onAdaptation);
      player.removeEventListener?.('trackschanged', onTracksChanged);
      player.removeEventListener?.('textchanged', onTracksChanged);
      if (typeof player.destroy === 'function') await player.destroy();
    },
  });
};
