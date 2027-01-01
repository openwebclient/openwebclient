import { resolveNextPlayableItem, resolvePlayableCatalogItem } from '../catalog/resolvePlayableItem.ts';
import { resolveInitialSubtitlePolicy } from './subtitleForwarding.ts';
import type {
  PlaybackActionControllerOptions,
  PlaybackActionItemLike,
  PlaybackActionPlayOptions,
} from './types/index.ts';

/** Creates a headless playback action controller with busy-state, routing, mount, and toast lifecycle. */
export const createPlaybackActionController = <
  TItem extends PlaybackActionItemLike = PlaybackActionItemLike,
  TSource extends string = string,
  TDevice = unknown,
  TEventBus = unknown,
  TResult = unknown,
>(
  deps: PlaybackActionControllerOptions<TItem, TSource, TDevice, TEventBus, TResult>,
): ((item: TItem, source?: TSource, playOptions?: PlaybackActionPlayOptions) => Promise<void>) => {
  const { feedback } = deps;

  return async (item, source = deps.defaultSource, playOptions) => {
    const pending = item.isLive ? `Tuning ${item.title}…` : `Loading ${item.title}…`;
    if (!feedback.begin('play', pending)) return;

    if (source !== undefined) deps.setBusy?.(source, item.id, true);
    try {
      const activeItems = deps.getActiveItems();
      const fullItem = resolvePlayableCatalogItem(activeItems, item.id) ?? item;
      const preflightError = deps.preflightCheck?.(fullItem) ?? null;
      if (preflightError) {
        feedback.fail('play', preflightError);
        deps.notify(preflightError);
        return;
      }

      const maybeInfo = deps.resolvePlaybackInfo?.(fullItem, playOptions) ?? null;
      const resolvedInfo = maybeInfo && 'then' in maybeInfo ? await maybeInfo.catch(() => null) : maybeInfo;

      const maybeNext = deps.resolveNextItem?.(fullItem) ?? null;
      const customNext = maybeNext && 'then' in maybeNext ? await maybeNext.catch(() => null) : maybeNext;
      const upNextItem = customNext ?? resolveNextPlayableItem(activeItems, fullItem);
      const streamUrl = resolvedInfo?.streamUrl ?? fullItem.streamUrl;
      const streamFormat = resolvedInfo?.format ?? fullItem.streamFormat;

      const assSubtitleUrl = resolvedInfo?.assSubtitleUrl ?? fullItem.assSubtitleUrl ?? null;
      const subtitlesUrl = resolvedInfo?.subtitlesUrl ?? fullItem.subtitlesUrl ?? null;
      const fontAttachmentUrls = resolvedInfo?.fontAttachmentUrls ?? fullItem.fontAttachmentUrls;

      const { subtitleFallbackUrls, subtitleRequiresServerBurnIn } = resolveInitialSubtitlePolicy(
        resolvedInfo, fullItem, playOptions, subtitlesUrl, assSubtitleUrl,
      );
      const subtitleTracks = resolvedInfo?.subtitleTracks
        ?? fullItem.subtitleTracks
        ?? (fullItem.isLive ? ['off'] : fullItem.hasEmbeddedSubtitles ? ['off', 'en'] : ['off', 'en-US']);

      deps.setActivePlayingItem(fullItem);

      deps.getPlayer().load(fullItem, {
        upNextItem,
        playbackInfo: {
          itemId: fullItem.id,
          ...(resolvedInfo?.mediaSourceId ? { mediaSourceId: resolvedInfo.mediaSourceId } : {}),
          ...(resolvedInfo?.playSessionId !== undefined ? { playSessionId: resolvedInfo.playSessionId } : {}),
          streamUrl,
          format: streamFormat,
          playMethod: resolvedInfo?.playMethod ?? 'DirectStream',
          audioTracks: resolvedInfo?.audioTracks ? [...resolvedInfo.audioTracks] : (fullItem.hasEmbeddedSubtitles ? ['en-US'] : ['Default']),
          subtitleTracks: [...subtitleTracks],
          ...(resolvedInfo?.audioTrackDescriptors ? { audioTrackDescriptors: [...resolvedInfo.audioTrackDescriptors] } : {}),
          ...(resolvedInfo?.subtitleTrackDescriptors ? { subtitleTrackDescriptors: [...resolvedInfo.subtitleTrackDescriptors] } : {}),
          ...(assSubtitleUrl !== null ? { assSubtitleUrl } : {}),
          ...(subtitlesUrl !== null ? { subtitlesUrl } : {}),
          ...(subtitleFallbackUrls !== undefined ? { subtitleFallbackUrls: [...subtitleFallbackUrls] } : {}),
          ...(subtitleRequiresServerBurnIn !== undefined ? { subtitleRequiresServerBurnIn } : {}),
          ...(fontAttachmentUrls ? { fontAttachmentUrls: [...fontAttachmentUrls] } : {}),
          skipSegments: resolvedInfo?.skipSegments ? [...resolvedInfo.skipSegments] : (fullItem.skipSegments ?? []),
          trickplayCues: resolvedInfo?.trickplayCues ? [...resolvedInfo.trickplayCues] : [],
          adBreaks: resolvedInfo?.adBreaks ? [...resolvedInfo.adBreaks] : [],
        },
      });

      const startSec =
        typeof playOptions?.startTimeSec === 'number' &&
        Number.isFinite(playOptions.startTimeSec) &&
        playOptions.startTimeSec > 0
          ? Math.floor(playOptions.startTimeSec)
          : null;

      deps.navigate(startSec !== null ? `/player/${fullItem.id}?t=${startSec}` : `/player/${fullItem.id}`);
      deps.renderState();
      deps.focusPlayerHeading?.();

      const mounted = await deps.ensurePlayerMounted();
      if (!mounted) {
        const message = `Could not open player for: ${fullItem.title}`;
        feedback.fail('play', message);
        deps.notify(message);
        return;
      }

      deps.setStreamLoaded(true);
      const subtitlesText =
        fullItem.isLive || fullItem.hasEmbeddedSubtitles || assSubtitleUrl || subtitlesUrl || !deps.buildSubtitlesText
          ? null
          : await deps.buildSubtitlesText(fullItem);

      const resolvedAudioTracks = resolvedInfo?.audioTracks ? [...resolvedInfo.audioTracks] : undefined;
      const loaded = await mounted.loadMedia({
        streamUrl,
        format: streamFormat,
        deviceContext: deps.getDeviceContext(),
        eventBus: deps.eventBus,
        autoplay: true,
        posterUrl: fullItem.posterUrl ?? null,
        subtitlesText,
        ...(assSubtitleUrl !== null ? { assSubtitleUrl } : {}),
        ...(subtitlesUrl !== null ? { subtitlesUrl } : {}),
        ...(subtitleFallbackUrls !== undefined ? { subtitleFallbackUrls: [...subtitleFallbackUrls] } : {}),
        ...(subtitleRequiresServerBurnIn !== undefined ? { subtitleRequiresServerBurnIn } : {}),
        ...(fontAttachmentUrls?.length ? { fontAttachmentUrls: [...fontAttachmentUrls] } : {}),
        ...(deps.jassubWorkerUrl ? { jassubWorkerUrl: deps.jassubWorkerUrl } : {}),
        ...(deps.jassubWasmUrl ? { jassubWasmUrl: deps.jassubWasmUrl } : {}),
        ...(deps.jassubLoader ? { jassubLoader: deps.jassubLoader } : {}),
        ...(resolvedAudioTracks?.length ? { audioTracks: resolvedAudioTracks } : {}),
        subtitleTracks: [...subtitleTracks],
      });

      if (loaded) {
        if (startSec !== null && !fullItem.isLive) {
          deps.getPlayer().seek?.(startSec);
        }
        const message = fullItem.isLive ? `Now tuned to: ${fullItem.title}` : `Now playing: ${fullItem.title}`;
        feedback.settle('play', message);
        deps.notify(message);
      } else {
        const message = `Playback failed: ${fullItem.title}`;
        feedback.fail('play', message);
        deps.notify(message);
      }
    } catch {
      const message = `Playback failed: ${item.title}`;
      feedback.fail('play', message);
      deps.notify(message);
    } finally {
      if (source !== undefined) deps.setBusy?.(source, item.id, false);
      deps.renderState();
    }
  };
};
