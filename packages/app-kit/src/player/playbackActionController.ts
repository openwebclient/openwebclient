import { resolveNextPlayableItem, resolvePlayableCatalogItem } from '../catalog/resolvePlayableItem.ts';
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
      const upNextItem = resolveNextPlayableItem(activeItems, fullItem);
      deps.setActivePlayingItem(fullItem);

      deps.getPlayer().load(fullItem, {
        upNextItem,
        playbackInfo: {
          itemId: fullItem.id,
          streamUrl: fullItem.streamUrl,
          format: fullItem.streamFormat,
          playMethod: 'DirectStream',
          audioTracks: fullItem.hasEmbeddedSubtitles ? ['en-US'] : ['Default'],
          subtitleTracks: fullItem.isLive ? ['off'] : fullItem.hasEmbeddedSubtitles ? ['off', 'en'] : ['off', 'en-US'],
          skipSegments: fullItem.skipSegments ?? [],
          trickplayCues: [],
          adBreaks: [],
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
        fullItem.isLive || fullItem.hasEmbeddedSubtitles || !deps.buildSubtitlesText
          ? null
          : await deps.buildSubtitlesText(fullItem);

      const loaded = await mounted.loadMedia({
        streamUrl: fullItem.streamUrl,
        format: fullItem.streamFormat,
        deviceContext: deps.getDeviceContext(),
        eventBus: deps.eventBus,
        autoplay: true,
        posterUrl: fullItem.posterUrl ?? null,
        subtitlesText,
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
