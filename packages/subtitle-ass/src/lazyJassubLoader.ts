import {
  createAssSubtitleRenderer,
  type LibassRendererInstance,
  type LibassSubtitleBridge,
} from './assRendererBridge.ts';

export {
  PUBLIC_SHAKA_DEMO_STREAMS,
  SAMPLE_ASS_SUBTITLE_TRACK,
  type PublicDemoStream,
} from './demoStreams.ts';

/** Constructor signature for dynamically imported `jassub` / WASM `libass` renderers. */
export interface JassubConstructorLike {
  new (options: {
    video: HTMLVideoElement;
    subContent: string;
    workerUrl?: string;
    wasmUrl?: string;
    fonts?: ReadonlyArray<string>;
  }): {
    setTrack(assContent: string): void;
    resize?(): void;
    destroy(): void;
  };
}

/** Configuration for lazy on-demand loading of a WASM `jassub` subtitle worker. */
export interface LazyJassubOptions {
  video?: HTMLVideoElement | null;
  workerUrl?: string | undefined;
  wasmUrl?: string | undefined;
  fonts?: ReadonlyArray<string>;
  lowMemoryMode?: boolean;
  onDispose?: () => void;
  loadConstructor?: (() => Promise<JassubConstructorLike | null>) | undefined;
}

/** Coalescing, reclaimable lazy loader for the optional `jassub` constructor. */
export interface LazyJassubLoader {
  load(): Promise<JassubConstructorLike | null>;
  reclaim(): void;
  isLoaded(): boolean;
}

/** Creates a coalescing, reclaimable loader for `jassub` so concurrent activations share one import. */
export const createLazyJassubLoader = (
  loadConstructor?: () => Promise<JassubConstructorLike | null>,
): LazyJassubLoader => {
  let cached: JassubConstructorLike | null = null;
  let inflight: Promise<JassubConstructorLike | null> | null = null;

  return Object.freeze({
    async load(): Promise<JassubConstructorLike | null> {
      if (cached) return cached;
      if (!loadConstructor) return null;

      if (!inflight) {
        inflight = loadConstructor()
          .then((ctor) => {
            cached = ctor;
            inflight = null;
            return ctor;
          })
          .catch(() => {
            cached = null;
            inflight = null;
            return null;
          });
      }

      return inflight;
    },
    reclaim(): void {
      cached = null;
      inflight = null;
    },
    isLoaded: () => cached !== null,
  });
};

/**
 * Lazily resolves an optional `jassub` / `libass` WebAssembly renderer on demand
 * (zero upfront bundle cost) and adapts it to `LibassSubtitleBridge`, falling back
 * cleanly to DOM subtitle cues on Smart TV low-memory mode or when WASM is unavailable.
 */
export const createLazyJassubBridge = async (
  options: LazyJassubOptions = {},
): Promise<LibassSubtitleBridge> => {
  const { video = null, workerUrl, wasmUrl, fonts, lowMemoryMode = false, onDispose, loadConstructor } = options;
  if (lowMemoryMode || !video || !loadConstructor) {
    return createAssSubtitleRenderer({ factory: null });
  }

  const ResolvedCtor = await createLazyJassubLoader(loadConstructor).load();
  if (!ResolvedCtor) {
    return createAssSubtitleRenderer({ factory: null });
  }

  return createAssSubtitleRenderer({
    factory: (assContent: string): LibassRendererInstance => {
      const instance = new ResolvedCtor({
        video,
        subContent: assContent,
        ...(workerUrl !== undefined ? { workerUrl } : {}),
        ...(wasmUrl !== undefined ? { wasmUrl } : {}),
        ...(fonts !== undefined ? { fonts } : {}),
      });
      let instanceDisposed = false;

      return {
        setTrack: (next: string) => instance.setTrack(next),
        resize: () => instance.resize?.(),
        dispose: () => {
          if (instanceDisposed) return;
          instanceDisposed = true;
          try {
            instance.destroy();
          } finally {
            onDispose?.();
          }
        },
      };
    },
  });
};
