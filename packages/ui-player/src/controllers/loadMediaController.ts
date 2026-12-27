import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type { EventBus } from '@openwebclient/core/types';
import { parseBif } from '@openwebclient/media-core/bifParser';
import type { JassubConstructorLike } from '@openwebclient/media-core/jellyfin/lazyJassubLoader';
import { resolveNetworkStream, type ParsedNetworkStream } from '@openwebclient/media-core/network/index';
import type { DrmConfigInput } from '@openwebclient/media-core/types';
import {
  createVideoElementDriver,
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  withStreamLoadTimeout,
} from '@openwebclient/media-shaka/driver/index';
import type { ShakaModuleLike } from '@openwebclient/media-shaka/shaka/index';
import type { DeviceContext } from '@openwebclient/platform/types';
import type { VideoPlayerHostLike } from '../constants.ts';
import { readStoredGatewayUrl } from '../launcher/sourceLauncherHelpers.ts';
import { readVideoReadyState, syncDiscoveredMediaTracks, toVideoElementLike } from './mediaDriverAdapter.ts';
import { syncLiveSeekBounds } from './playerSeek.ts';
import { resetSkipForMediaLoad } from './skipSegmentState.ts';
import { bindNativeTextTrackListeners, loadPlayerSubtitles } from './subtitleLoader.ts';
/** Stream URL, format, DRM, subtitle, ASS/JASSUB, MediaSegments, and `.bif` options passed to `loadMedia()`. */
export interface LoadPlayerMediaOptions {
  streamUrl?: string;
  format?: string;
  drm?: DrmConfigInput | null;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  shakaModule?: ShakaModuleLike | null;
  subtitlesText?: string | null;
  subtitlesUrl?: string | null;
  assSubtitleUrl?: string | null;
  fontAttachmentUrls?: ReadonlyArray<string>;
  jassubLoader?: () => Promise<JassubConstructorLike | null>;
  skipSegments?: ReadonlyArray<SkipSegment>;
  autoSkipIntros?: boolean;
  bifBuffer?: Uint8Array | ArrayBuffer | ArrayBufferView | null;
  autoplay?: boolean;
  streamGatewayUrl?: string | null;
  /** Bounded startup timeout for driver/adaptive attach/load; non-positive disables it. */
  loadTimeoutMs?: number;
}

function failMediaLoad(host: VideoPlayerHostLike, message: string): null {
  host._errorMessage = message;
  host._state = { ...host._state, loadingState: 'idle' };
  host.updateView();
  return null;
}

function resolveOptionalNetworkSource(
  streamUrl: string,
  options: { streamGatewayUrl?: string | null; autoplay: boolean },
): ParsedNetworkStream | null {
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(streamUrl.trim())) return null;
  return resolveNetworkStream(streamUrl, {
    autoplay: options.autoplay,
    ...(options.streamGatewayUrl !== undefined ? { streamGatewayUrl: options.streamGatewayUrl } : {}),
  });
}
function resetHostForMediaLoad(host: VideoPlayerHostLike, skipSegments: ReadonlyArray<SkipSegment>, autoSkipIntros?: boolean): void {
  host._errorMessage = '';
  host._hasMediaSource = true;
  host._resolvedMediaDurationSec = 0;
  host._liveStartPosSec = null;

  host._streamTextTracks = [];
  host._unbindTracks?.();
  host._unbindTracks = null;

  host._state = {
    ...host._state,
    positionSec: 0,
    durationSec: host._state.isLive ? host._state.durationSec : 0,
    audioTracks: [],
    subtitleTracks: ['off'],
    loadingState: 'loading',
    activeSkipSegment: null,
    ...(host._state.isLive ? { liveEdgeSec: null, seekableStartSec: null } : {}),
  };

  resetSkipForMediaLoad(host, skipSegments);
  if (typeof autoSkipIntros === 'boolean') host._autoSkipIntros = autoSkipIntros;
  host.updateView();
}
export async function loadPlayerMedia(
  host: VideoPlayerHostLike,
  opts: LoadPlayerMediaOptions = {},
) {
  const {
    streamUrl, format = 'direct', drm = null, deviceContext = null, eventBus = null,
    shakaModule = null, skipSegments = [], autoSkipIntros, bifBuffer = null,
    autoplay = false, streamGatewayUrl = null, loadTimeoutMs = DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  } = opts;

  host.ensureDom();
  if (!host._els?.video || !streamUrl) return null;
  resetHostForMediaLoad(host, skipSegments, autoSkipIntros);
  const effectiveGateway = streamGatewayUrl ?? host._streamGatewayUrl ?? (readStoredGatewayUrl() || null);

  let resolved: ParsedNetworkStream | null = null;
  try {
    resolved = resolveOptionalNetworkSource(streamUrl, { streamGatewayUrl: effectiveGateway, autoplay });
  } catch (err: unknown) {
    return failMediaLoad(host, err instanceof Error ? err.message : String(err));
  }

  if (resolved?.requiresGateway) {
    return failMediaLoad(host, resolved.gatewayGuidance || 'Stream requires an HTTP remux gateway.');
  }

  await loadPlayerSubtitles(host, opts);
  if (bifBuffer) {
    try { host._bif = parseBif(bifBuffer); } catch { host._bif = null; }
  }

  if (!host._driver) {
    host._driver = createVideoElementDriver({
      videoElement: toVideoElementLike(host._els.video),
      deviceContext,
      eventBus,
      shakaModule,
      loadTimeoutMs,
    });
  }

  const effectiveUrl = resolved?.playableUrl ?? streamUrl;
  const effectiveFormat = format !== 'direct' ? format : (resolved?.format ?? format);

  try {
    const result = await withStreamLoadTimeout(
      host._driver.loadStream({ streamUrl: effectiveUrl, format: effectiveFormat, drm, autoplay, loadTimeoutMs }),
      loadTimeoutMs,
    );
    host._qos = host._driver.getQos();

    const syncTracks = (): void => syncDiscoveredMediaTracks(host, result.adapter, Boolean(opts.subtitlesUrl));
    syncTracks();

    const unbindBus = eventBus?.on('player:tracks-changed', () => { syncTracks(); host.updateView(); }) ?? null;
    const unbindNative = bindNativeTextTrackListeners(host, () => { syncTracks(); host.updateView(); });
    host._unbindTracks = () => { unbindBus?.(); unbindNative(); };

    if (host._state.isLive) syncLiveSeekBounds(host);
    if (readVideoReadyState(host._els.video) >= 2) host._state = { ...host._state, loadingState: 'idle' };
    host.updateView();
    return resolved ? { ...result, resolved } : result;
  } catch (err: unknown) {
    return failMediaLoad(host, err instanceof Error ? err.message : String(err));
  }
}
