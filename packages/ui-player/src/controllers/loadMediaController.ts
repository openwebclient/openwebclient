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
import type { DrmConfigInput } from '@openwebclient/data-types/player';
import type { DeviceContext } from '@openwebclient/data-types/device';
import type { VideoPlayerHostLike } from '../constants.ts';
import { readStoredGatewayUrl } from '@openwebclient/ui-player-chrome/launcher-helpers';
import { failVideoPlayerMediaLoad, resetHostForMediaLoad } from '../sync/playerLifecycle.ts';
import { syncPlayerAudioUi } from '../sync/playerAudioSync.ts';
import { readVideoReadyState, syncDiscoveredMediaTracks, toVideoElementLike } from './mediaDriverAdapter.ts';
import { applyStoredPlaybackControls } from './playback/playbackPreferencesController.ts';
import { syncLiveSeekBounds } from './playerSeek.ts';
import { bindNativeTextTrackListeners, loadPlayerSubtitles } from './subtitleLoader.ts';
/** Stream URL, format, DRM, subtitle, ASS/JASSUB, MediaSegments, and `.bif` options passed to `loadMedia()`. */
export interface LoadPlayerMediaOptions {
  streamUrl?: string;
  format?: string;
  drm?: DrmConfigInput | null;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  shakaModule?: ShakaModuleLike | null;
  driverFactory?: RegisteredVideoDriverFactory | null;
  subtitlesText?: string | null;
  subtitlesUrl?: string | null;
  assSubtitleUrl?: string | null;
  fontAttachmentUrls?: ReadonlyArray<string>;
  jassubLoader?: () => Promise<JassubConstructorLike | null>;
  skipSegments?: ReadonlyArray<SkipSegment>;
  autoSkipIntros?: boolean;
  bifBuffer?: Uint8Array | ArrayBuffer | ArrayBufferView | null;
  autoplay?: boolean;
  posterUrl?: string | null;
  streamGatewayUrl?: string | null;
  /** Bounded startup timeout for driver/adaptive attach/load; non-positive disables it. */
  loadTimeoutMs?: number;
}

const resolveOptionalNetworkSource = (
  streamUrl: string,
  options: { streamGatewayUrl?: string | null; autoplay: boolean },
): ParsedNetworkStream | null => {
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(streamUrl.trim())) return null;
  return resolveNetworkStream(streamUrl, {
    autoplay: options.autoplay,
    ...(options.streamGatewayUrl !== undefined ? { streamGatewayUrl: options.streamGatewayUrl } : {}),
  });
};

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
  if (posterUrl !== undefined) host._els.video.poster = posterUrl || '';
  resetHostForMediaLoad(host, skipSegments, autoSkipIntros);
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

  await loadPlayerSubtitles(host, opts);
  if (bifBuffer) {
    try { host._bif = parseBif(bifBuffer); } catch { host._bif = null; }
  }

  if (!host._driver) {
    const createDriver = driverFactory ?? getDefaultVideoDriver();
    host._driver = createDriver({
      videoElement: toVideoElementLike(host._els.video),
      deviceContext,
      eventBus,
      shakaModule,
      loadTimeoutMs,
    });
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

    const syncTracks = (): void => syncDiscoveredMediaTracks(host, result.adapter, Boolean(opts.subtitlesUrl));
    syncTracks();
    applyStoredPlaybackControls(host);
    syncPlayerAudioUi(host, host._els.video, host._els);

    const unbindBus = eventBus?.on('player:tracks-changed', () => { syncTracks(); host.updateView(); }) ?? null;
    const unbindNative = bindNativeTextTrackListeners(host, () => { syncTracks(); host.updateView(); });
    host._unbindTracks = () => { unbindBus?.(); unbindNative(); };

    if (host._state.isLive) syncLiveSeekBounds(host);

    const autoplayBlocked = Boolean(autoplay && (result.autoplay?.started === false || host._els.video.paused));
    host._autoplayBlocked = autoplayBlocked;
    if (autoplayBlocked) {
      host._state = { ...host._state, status: 'paused', loadingState: 'idle', autoplayBlocked: true };
    } else if (!autoplay && readVideoReadyState(host._els.video) >= 2 && host._els.video.paused !== false) {
      host._state = { ...host._state, status: 'paused', loadingState: 'idle', autoplayBlocked: false };
    } else if (readVideoReadyState(host._els.video) >= 2 && !host._els.video.paused) {
      host._state = { ...host._state, status: 'playing', loadingState: 'idle', autoplayBlocked: false };
    }
    host.updateView();
    return resolved ? { ...result, resolved } : result;
  } catch (err: unknown) {
    return failVideoPlayerMediaLoad(host, err instanceof Error ? err.message : String(err));
  }
};
