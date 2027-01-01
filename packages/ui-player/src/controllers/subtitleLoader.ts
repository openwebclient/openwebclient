import { fetchSubtitleWithFallback, type SubtitleTextFetcher } from '@openwebclient/playback-core';
import { fetchTextWithTimeout } from '@openwebclient/primitives/http';
import {
  createLazyJassubBridge,
  type JassubConstructorLike,
} from '@openwebclient/subtitle-ass/lazyJassubLoader';
import { parseSubtitles } from '@openwebclient/media-parsers/subtitles';
import type { VideoPlayerHostLike } from '../constants.ts';

/** Options for loading sidecar WebVTT/SRT/ASS subtitles into a video player host. */
export interface LoadSubtitlesInput {
  subtitlesText?: string | null;
  subtitlesUrl?: string | null;
  subtitleFallbackUrls?: ReadonlyArray<string>;
  subtitleRequiresServerBurnIn?: boolean;
  subtitleFetcher?: SubtitleTextFetcher;
  subtitleTimeoutMs?: number;
  assSubtitleUrl?: string | null;
  fontAttachmentUrls?: ReadonlyArray<string>;
  jassubWorkerUrl?: string;
  jassubWasmUrl?: string;
  jassubLoader?: () => Promise<JassubConstructorLike | null>;
}

/** Loads sidecar WebVTT/SRT/ASS cues into `host`, classifying fetch/parse/render failures cleanly. */
export const loadPlayerSubtitles = async (
  host: VideoPlayerHostLike,
  input: LoadSubtitlesInput,
): Promise<void> => {
  host._subtitleLoadError = null;
  host._subtitleFallbackActive = false;

  if (input.subtitleRequiresServerBurnIn) {
    host._cues = [];
    host._subtitleLoadError = {
      kind: 'bitmap-burnin-required',
      message: 'Bitmap subtitle track requires server-side burn-in transcode',
      action: 'transcode-burn-in',
    };
    return;
  }

  if (input.assSubtitleUrl) {
    try {
      const rawAss = await fetchTextWithTimeout(input.assSubtitleUrl, { timeoutMs: 8000 });
      if (!rawAss) {
        host._subtitleLoadError = { kind: 'fetch-error', message: 'ASS subtitle URL returned empty response' };
        return;
      }

      host._cues = parseSubtitles(rawAss);
      if (host._cues.length === 0) {
        host._subtitleLoadError = { kind: 'parse-error', message: 'ASS subtitle source contained 0 valid cues' };
      }

      host._assBridge?.destroy();
      const bridge = await createLazyJassubBridge({
        video: host._els?.video ?? null,
        fonts: input.fontAttachmentUrls ?? [],
        workerUrl: input.jassubWorkerUrl,
        wasmUrl: input.jassubWasmUrl,
        loadConstructor: input.jassubLoader,
      });
      bridge.loadAssTrack(rawAss);
      host._assBridge = bridge;
    } catch (err: unknown) {
      host._subtitleLoadError = {
        kind: host._cues.length > 0 ? 'render-error' : 'fetch-error',
        message: (err instanceof Error ? err.message : String(err)) || 'ASS subtitle loading failed',
      };
    }
    return;
  }

  if (input.subtitlesText) {
    host._cues = parseSubtitles(input.subtitlesText);
    if (host._cues.length === 0) {
      host._subtitleLoadError = { kind: 'parse-error', message: 'Provided subtitle text contained 0 valid cues' };
    }
    return;
  }

  const fallbackUrls = Array.from(new Set([...(input.subtitlesUrl ? [input.subtitlesUrl] : []), ...(input.subtitleFallbackUrls ?? [])]));

  if (fallbackUrls.length > 0) {
    const res = await fetchSubtitleWithFallback({
      fallbackUrls,
      ...(input.subtitleTimeoutMs !== undefined ? { timeoutMs: input.subtitleTimeoutMs } : {}),
      ...(input.subtitleFetcher !== undefined ? { fetcher: input.subtitleFetcher } : {}),
    });

    if (!res.payload || (res.state !== 'ok' && res.state !== 'fallback-active')) {
      host._cues = [];
      host._subtitleLoadError = {
        kind: input.subtitleFallbackUrls?.length ? 'extraction-failed' : 'fetch-error',
        message: res.failureReason || 'Subtitle URL returned empty response or failed HTTP fetch',
        action: res.action ?? 'retry',
      };
      return;
    }

    host._subtitleFallbackActive = res.usedFallback;
    host._cues = parseSubtitles(res.payload);
    if (host._cues.length === 0) {
      host._subtitleLoadError = {
        kind: 'parse-error',
        message: 'Subtitle file parsed with 0 valid cues',
        action: 'retry',
      };
    }
    return;
  }

  host._cues = [];
  host._assBridge?.destroy();
  host._assBridge = null;
};

/** Binds native `<video>.textTracks` `addtrack` and `cuechange` events for immediate embedded caption sync. */
export const bindNativeTextTrackListeners = (
  host: VideoPlayerHostLike,
  onTracksChanged: () => void,
): () => void => {
  const cleanups: Array<() => void> = [];
  const list = host._els?.video?.textTracks;
  if (!list) return () => {};

  const attached = new WeakSet<object>();
  const onCueChange = (): void => { host.updateCaption(); };
  const attachAll = (): void => {
    for (const track of Array.from(list)) {
      if (attached.has(track)) continue;
      attached.add(track);
      track.addEventListener?.('cuechange', onCueChange);
      cleanups.push(() => track.removeEventListener?.('cuechange', onCueChange));
    }
  };

  attachAll();
  const onAddTrack = (): void => { attachAll(); onTracksChanged(); };
  if (typeof list.addEventListener === 'function') {
    list.addEventListener('addtrack', onAddTrack);
    cleanups.push(() => list.removeEventListener?.('addtrack', onAddTrack));
  }
  return () => { for (const fn of cleanups) fn(); };
};
