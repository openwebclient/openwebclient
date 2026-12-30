/** Minimal structural playback state returned while the real playback engine is still loading. */
export interface LazyPlaybackBaseState {
  readonly item: { readonly id: string; readonly title?: string } | null;
  readonly status: string;
  readonly upNextItem: unknown;
}

/** Structural playback engine contract accepted by `createLazyPlaybackController`. */
export interface LazyPlaybackEngineLike<TState extends LazyPlaybackBaseState = LazyPlaybackBaseState> {
  getState(): TState;
  load(item: { readonly id: string; readonly title?: string }, options?: { readonly upNextItem?: unknown }): TState;
  play(): TState;
  pause(): TState;
  seek(positionSec: number): TState;
  skipActiveSegment(): TState;
  stop(): TState;
  startAdBreak(adBreak: never): TState;
  endAdBreak(): TState;
  setAudioTrack(trackId: string): TState;
  setSubtitleTrack(trackId: string): TState;
  setPlaybackRate(rate: number): TState;
  setSubtitleStyle(style: never): TState;
  sendHeartbeat(): TState;
  complete(): TState;
}

/** Driver-injectable dependencies for `createLazyPlaybackController`. */
export interface LazyPlaybackControllerDeps<
  TEngine extends LazyPlaybackEngineLike<TState>,
  TState extends LazyPlaybackBaseState = ReturnType<TEngine['getState']>,
> {
  readonly idleState: TState;
  readonly createEngine: () => Promise<TEngine>;
  readonly onReady?: (engine: TEngine) => void;
}

/** Handle returned by `createLazyPlaybackController`. */
export interface LazyPlaybackController<TEngine> {
  readonly proxy: TEngine;
  readonly ensurePlaybackEngine: () => Promise<TEngine>;
  readonly resetForTarget: () => Promise<void>;
}

/**
 * Creates a driver-agnostic lazy playback proxy that defers loading `media-core`
 * and streaming drivers (Shaka, HTML5, Tizen) until a playback route is entered.
 */
export const createLazyPlaybackController = <
  TEngine extends LazyPlaybackEngineLike<TState>,
  TState extends LazyPlaybackBaseState = ReturnType<TEngine['getState']>,
>(
  deps: LazyPlaybackControllerDeps<TEngine, TState>,
): LazyPlaybackController<TEngine> => {
  let realPlayer: TEngine | null = null;
  let loadPromise: Promise<TEngine> | null = null;
  let pendingLoad: {
    item: { readonly id: string; readonly title?: string };
    options: { readonly upNextItem?: unknown } | undefined;
  } | null = null;

  const ensurePlaybackEngine = async (): Promise<TEngine> => {
    if (realPlayer) return realPlayer;
    if (!loadPromise) {
      loadPromise = deps.createEngine().then((engine) => {
        realPlayer = engine;
        if (pendingLoad) {
          realPlayer.load(pendingLoad.item, pendingLoad.options);
          pendingLoad = null;
        }
        deps.onReady?.(realPlayer);
        return realPlayer;
      }).catch((err: unknown) => {
        loadPromise = null;
        throw err;
      });
    }
    return loadPromise;
  };

  const resetForTarget = async (): Promise<void> => {
    if (!realPlayer) return;
    realPlayer = await deps.createEngine();
  };

  const getPendingState = (): TState => (
    pendingLoad
      ? {
          ...deps.idleState,
          item: { id: pendingLoad.item.id, title: pendingLoad.item.title ?? '' },
          status: 'loading',
          upNextItem: pendingLoad.options?.upNextItem ?? null,
        }
      : deps.idleState
  );

  const proxyImpl: LazyPlaybackEngineLike<TState> = {
    getState: () => (realPlayer ? realPlayer.getState() : getPendingState()),
    load: (item, options) => {
      if (realPlayer) return realPlayer.load(item, options);
      pendingLoad = { item, options };
      return {
        ...deps.idleState,
        item: { id: item.id, title: item.title ?? '' },
        upNextItem: options?.upNextItem ?? null,
      };
    },
    play: () => (realPlayer ? realPlayer.play() : deps.idleState),
    pause: () => (realPlayer ? realPlayer.pause() : deps.idleState),
    seek: (t) => (realPlayer ? realPlayer.seek(t) : deps.idleState),
    skipActiveSegment: () => (realPlayer ? realPlayer.skipActiveSegment() : deps.idleState),
    stop: () => (realPlayer ? realPlayer.stop() : deps.idleState),
    startAdBreak: (b) => (realPlayer ? realPlayer.startAdBreak(b) : deps.idleState),
    endAdBreak: () => (realPlayer ? realPlayer.endAdBreak() : deps.idleState),
    setAudioTrack: (t) => (realPlayer ? realPlayer.setAudioTrack(t) : deps.idleState),
    setSubtitleTrack: (t) => (realPlayer ? realPlayer.setSubtitleTrack(t) : deps.idleState),
    setPlaybackRate: (r) => (realPlayer ? realPlayer.setPlaybackRate(r) : deps.idleState),
    setSubtitleStyle: (s) => (realPlayer ? realPlayer.setSubtitleStyle(s) : deps.idleState),
    sendHeartbeat: () => (realPlayer ? realPlayer.sendHeartbeat() : deps.idleState),
    complete: () => (realPlayer ? realPlayer.complete() : deps.idleState),
  };

  const isTargetEngine = (val: LazyPlaybackEngineLike<TState>): val is TEngine =>
    typeof val.getState === 'function' &&
    typeof val.load === 'function' &&
    typeof val.play === 'function' &&
    typeof val.pause === 'function' &&
    typeof val.seek === 'function' &&
    typeof val.stop === 'function' &&
    typeof val.complete === 'function';

  if (!isTargetEngine(proxyImpl)) throw new Error();
  return { proxy: proxyImpl, ensurePlaybackEngine, resetForTarget };
};
