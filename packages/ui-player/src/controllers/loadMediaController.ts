import { diffSubtitleTrackManifest, type SubtitleTextFetcher } from '@openwebclient/playback-core';
import type { ShakaModuleLike, SkipSegment } from '@openwebclient/data-types';
import type { EventBus } from '@openwebclient/data-types/runtime';
import { parseBif } from '@openwebclient/media-parsers/bif';
import {
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  getDefaultVideoDriver,
  withStreamLoadTimeout,
  type RegisteredVideoDriverFactory,
} from '@openwebclient/media-core/driverRegistry';
import type { JassubConstructorLike } from '@openwebclient/subtitle-ass/lazyJassubLoader';
import { resolveNetworkStream, type ParsedNetworkStream } from '@openwebclient/media-core/network/index';
import { PLAYER_EVENT, type DrmConfigInput } from '@openwebclient/data-types/player';
import type { DeviceContext } from '@openwebclient/data-types/device';
import type { VideoPlayerHostLike } from '../constants.ts';
import { readStoredGatewayUrl } from '@openwebclient/ui-player-chrome/launcher-helpers';
import { failVideoPlayerMediaLoad, resetHostForMediaLoad } from '../sync/playerLifecycle.ts';
import { syncPlayerAudioUi } from '../sync/playerAudioSync.ts';
import { syncDiscoveredMediaTracks, toVideoElementLike } from './mediaDriverAdapter.ts';
import { applyStoredPlaybackControls } from './playback/playbackPreferencesController.ts';
import { syncLiveSeekBounds } from './playerSeek.ts';
import { bindPlaybackErrorListener, finalizeLoadedMediaState } from './playback/startupWatchdog.ts';
import { bindNativeTextTrackListeners, loadPlayerSubtitles } from './subtitleLoader.ts';
/** Stream URL, format, DRM, subtitle, ASS/JASSUB, MediaSegments, and `.bif` options passed to `loadMedia()`. */
export interface LoadPlayerMediaOptions {
  streamUrl?: string; format?: string; drm?: DrmConfigInput | null;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null; eventBus?: EventBus | null;
  shakaModule?: ShakaModuleLike | null; driverFactory?: RegisteredVideoDriverFactory | null;
  subtitlesText?: string | null; subtitlesUrl?: string | null;
  subtitleFallbackUrls?: ReadonlyArray<string>; subtitleRequiresServerBurnIn?: boolean;
  subtitleFetcher?: SubtitleTextFetcher; subtitleTimeoutMs?: number;
  assSubtitleUrl?: string | null; fontAttachmentUrls?: ReadonlyArray<string>;
  jassubWorkerUrl?: string; jassubWasmUrl?: string; jassubLoader?: () => Promise<JassubConstructorLike | null>;
  audioTracks?: ReadonlyArray<string>; subtitleTracks?: ReadonlyArray<string>;
  skipSegments?: ReadonlyArray<SkipSegment>; autoSkipIntros?: boolean;
  bifBuffer?: Uint8Array | ArrayBuffer | ArrayBufferView | null;
  autoplay?: boolean; posterUrl?: string | null; streamGatewayUrl?: string | null;
  loadTimeoutMs?: number;
}

const resolveOptionalNetworkSource = (
  streamUrl: string,
  options: { streamGatewayUrl?: string | null; autoplay: boolean },
): ParsedNetworkStream | null => (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(streamUrl.trim())
  ? resolveNetworkStream(streamUrl, { autoplay: options.autoplay, ...(options.streamGatewayUrl !== undefined ? { streamGatewayUrl: options.streamGatewayUrl } : {}) })
  : null);

export const loadPlayerMedia = async (
  host: VideoPlayerHostLike,
  opts: LoadPlayerMediaOptions = {},
) => {
  const {
    streamUrl, format = 'direct', drm = null, deviceContext = null, eventBus = null,
    shakaModule = null, driverFactory = null, skipSegments = [], autoSkipIntros, bifBuffer = null,
    autoplay = false, posterUrl, streamGatewayUrl = null, loadTimeoutMs = DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  } = opts;

  host.ensureDom();
  if (!host._els?.video || !streamUrl) return null;
  host._lastLoadMediaOptions = { ...opts };

  if (posterUrl !== undefined) host._els.video.poster = posterUrl || '';
  resetHostForMediaLoad(host, skipSegments, autoSkipIntros);

  if (opts.audioTracks?.length || opts.subtitleTracks?.length) {
    host._state = {
      ...host._state,
      ...(opts.audioTracks?.length ? { audioTracks: [...opts.audioTracks] } : {}),
      ...(opts.subtitleTracks?.length ? { subtitleTracks: Array.from(new Set(['off', ...opts.subtitleTracks])) } : {}),
    };
  }
  const effectiveGateway = streamGatewayUrl ?? host._streamGatewayUrl ?? (readStoredGatewayUrl() || null);

  let resolved: ParsedNetworkStream | null = null;
  try {
    resolved = resolveOptionalNetworkSource(streamUrl, { streamGatewayUrl: effectiveGateway, autoplay });
  } catch (err: unknown) {
    return failVideoPlayerMediaLoad(host, err instanceof Error ? err.message : String(err));
  }

  if (resolved?.requiresGateway) {
    return failVideoPlayerMediaLoad(host, resolved.gatewayGuidance || 'Stream requires an HTTP remux gateway.');
  }

  void loadPlayerSubtitles(host, opts)
    .then(() => { host.updateCaption(); host.updateView(); })
    .catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[ui-player] Non-fatal subtitle load error:', msg);
      host._subtitleLoadError ??= { kind: 'fetch-error', message: msg || 'Subtitle loading failed' };
      host.updateCaption();
    });
  if (bifBuffer) { try { host._bif = parseBif(bifBuffer); } catch { host._bif = null; } }

  if (!host._driver) {
    const createDriver = driverFactory ?? getDefaultVideoDriver();
    host._driver = createDriver({ videoElement: toVideoElementLike(host._els.video), deviceContext, eventBus, shakaModule, loadTimeoutMs });
  }

  const effectiveUrl = resolved?.playableUrl ?? streamUrl;
  const effectiveFormat = format !== 'direct' ? format : (resolved?.format ?? format);
  if (host._autoplayMuted) {
    host._els.video.muted = false;
    host._autoplayMuted = false;
  }

  try {
    const result = await withStreamLoadTimeout(
      host._driver.loadStream({ streamUrl: effectiveUrl, format: effectiveFormat, drm, autoplay, loadTimeoutMs }),
      loadTimeoutMs,
    );
    host._qos = host._driver.getQos();
    host._autoplayMuted = Boolean(result.autoplay?.mutedFallback && host._els.video.muted);

    const syncTracks = (): void => {
      syncDiscoveredMediaTracks(host, result.adapter, Boolean(opts.subtitlesUrl || opts.subtitleFallbackUrls?.length));
      const diff = diffSubtitleTrackManifest(host._lastSubtitleTrackManifest ?? [], host._state.subtitleTracks);
      if (diff.hasChanges) host._lastSubtitleTrackManifest = [...host._state.subtitleTracks];
    };
    syncTracks();
    applyStoredPlaybackControls(host);
    syncPlayerAudioUi(host, host._els.video, host._els);

    const unbindBus = eventBus?.on(PLAYER_EVENT.TRACKS_CHANGED, () => { syncTracks(); host.updateView(); }) ?? null;
    const unbindError = bindPlaybackErrorListener(host, eventBus);
    const unbindNative = bindNativeTextTrackListeners(host, () => { syncTracks(); host.updateView(); });
    host._unbindTracks = () => { unbindBus?.(); unbindError?.(); unbindNative(); };

    if (host._state.isLive) syncLiveSeekBounds(host);

    finalizeLoadedMediaState(host, host._els.video, {
      autoplay,
      blockedReason: result.autoplay?.blockedReason ?? null,
      ...(result.autoplay?.started !== undefined ? { started: result.autoplay.started } : {}),
      loadTimeoutMs,
    });
    host.updateView();
    return resolved ? { ...result, resolved } : result;
  } catch (err: unknown) {
    return failVideoPlayerMediaLoad(host, err instanceof Error ? err.message : String(err));
  }
};
