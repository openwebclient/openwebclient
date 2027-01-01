import { resolveStaticAssetUrl } from '@build-once-spa/runtime-base-path';
import type { JassubConstructorLike } from '@openwebclient/subtitle-ass/lazyJassubLoader';

/** Resolves a Workbench-bundled `assets/jassub/*` asset URL via `@build-once-spa/runtime-base-path`. */
export const resolveJassubAssetUrl = (fileName: string): string =>
  typeof window !== 'undefined' ? resolveStaticAssetUrl(`assets/jassub/${fileName}`) : `./assets/jassub/${fileName}`;

/** Strictly lazy loader for `jassub`, imported only when an ASS/SSA subtitle track is loaded. */
export const loadWorkbenchJassubConstructor = async (): Promise<JassubConstructorLike | null> => {
  const { default: Jassub } = await import('jassub');
  return class WorkbenchJassubAdapter {
    private readonly inner: InstanceType<typeof Jassub>;

    constructor(options: ConstructorParameters<JassubConstructorLike>[0]) {
      this.inner = new Jassub({
        video: options.video,
        subContent: options.subContent,
        ...(options.workerUrl !== undefined ? { workerUrl: options.workerUrl } : {}),
        ...(options.wasmUrl !== undefined ? { wasmUrl: options.wasmUrl } : {}),
        modernWasmUrl: resolveJassubAssetUrl('jassub-worker-modern.wasm'),
        wasmWorkerUrl: resolveJassubAssetUrl('jassub-worker.js'),
        modernWasmWorkerUrl: resolveJassubAssetUrl('jassub-worker-modern.js'),
        ...(options.fonts ? { fonts: [...options.fonts] } : {}),
      });
    }

    setTrack(assContent: string): void {
      void this.inner.ready.then(() => this.inner.renderer.setTrack(assContent));
    }

    resize(): void {
      void this.inner.resize();
    }

    destroy(): void {
      void this.inner.destroy();
    }
  };
};
