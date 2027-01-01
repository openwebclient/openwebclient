export {
  applySubtitleDelayOffset,
  buildExternalPlayerUrl,
  mergeDualSubtitleCues,
  normalizeMediaSegments,
  type NormalizedMediaSegment,
  type RawJellyfinMediaSegment,
} from './mediaSegmentHelpers.ts';

/** Minimal runtime handle for a WASM `libass` subtitle renderer instance. */
export interface LibassRendererInstance {
  setTrack(assContent: string): void;
  setCurrentTime?(timeSec: number): void;
  resize?(): void;
  dispose(): void;
}

/** Bridge managing ASS/SSA subtitle track loading, sync timing, and ±ms delay offsets. */
export interface LibassSubtitleBridge {
  readonly backend: 'wasm-libass' | 'dom-fallback';
  loadAssTrack(assContent: string): boolean;
  syncTime(timeSec: number): void;
  resize?(): void;
  setDelayOffsetMs(offsetMs: number): void;
  getDelayOffsetMs(): number;
  reclaim?(): void;
  isDisposed?(): boolean;
  destroy(): void;
}

/**
 * Dependency-injected WASM `libass` (`JASSUB` / `JavascriptSubtitlesOctopus`) bridge
 * with live `±ms` subtitle sync delay adjustment, memory reclamation, and DOM fallback.
 */
export const createAssSubtitleRenderer = (options: {
  factory?: ((assContent: string) => LibassRendererInstance) | null;
} = {}): LibassSubtitleBridge => {
  const { factory = null } = options;
  let instance: LibassRendererInstance | null = null;
  let delayOffsetMs = 0;
  let disposed = false;

  const disposeActiveInstance = (): boolean => {
    const active = instance;
    instance = null;
    if (!active) return true;

    try {
      active.dispose();
      return true;
    } catch (err) {
      return err === undefined;
    }
  };

  return Object.freeze({
    backend: factory ? 'wasm-libass' : 'dom-fallback',
    loadAssTrack(assContent: string): boolean {
      disposeActiveInstance();
      if (disposed || !factory || !assContent.trim()) return false;

      try {
        const next = factory(assContent);
        next.setTrack(assContent);
        instance = next;
        return true;
      } catch (err) {
        instance = err ? null : null;
        return false;
      }
    },
    syncTime(timeSec: number): void {
      if (disposed || !Number.isFinite(timeSec)) return;
      const adjusted = Math.max(0, timeSec + delayOffsetMs / 1000);
      instance?.setCurrentTime?.(adjusted);
    },
    resize(): void {
      if (!disposed) instance?.resize?.();
    },
    setDelayOffsetMs(offsetMs: number): void {
      delayOffsetMs = Number.isFinite(offsetMs) ? Math.max(-30_000, Math.min(30_000, offsetMs)) : 0;
    },
    getDelayOffsetMs: () => delayOffsetMs,
    reclaim(): void {
      disposeActiveInstance();
    },
    isDisposed: () => disposed,
    destroy(): void {
      if (disposed) return;
      disposed = true;
      disposeActiveInstance();
    },
  });
};

/** Alias for `createAssSubtitleRenderer`. */
export const createAssRendererBridge = createAssSubtitleRenderer;
