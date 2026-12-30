import { createSpaBootPipeline } from '@build-once-spa/app-boot';
import { parseQuery } from '@build-once-spa/client-router';
import { createMediaBootPreset } from '@openwebclient/app-kit/app';
import type { SbcSourceLauncher } from '@openwebclient/ui-player-chrome';
import { areComponentsLoadedForView, ensureComponentsForView, registerComponentGroup } from '#src/components/lazyRegistry.js';
import { loadWorkbenchGlossary } from './appBootHelpers.ts';
import { queryWorkbenchElements, unmountPlayerFromSlot } from './appElements.ts';
import { resolveWorkbenchRoute, WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES } from './routes.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { workbenchViewRegistry } from './viewRegistry.ts';
import { readWorkbenchUtilityState } from './workbenchUtilityAction.ts';
import { startWorkbench, type WorkbenchBootRefs } from './controllers/workbenchStart.ts';

/** Initializes and mounts the OpenClient Component Workbench SPA on `@build-once-spa/app-boot`. */
export const bootWorkbench = async (): Promise<void> => {
  const refs: WorkbenchBootRefs = {
    activeBackend: null,
    playerEl: null,
    streamLoaded: false,
    devTools: null,
    player: null,
  };
  let elsRef: ReturnType<typeof queryWorkbenchElements> | null = null;

  const unmountPlayer = (): void => {
    refs.playerEl = unmountPlayerFromSlot(
      elsRef?.viewHostEl?.querySelector<HTMLElement>('#player-slot') ?? null,
      refs.playerEl,
    );
    refs.streamLoaded = false;
    refs.player?.pause?.();
  };

  const preset = createMediaBootPreset<{
    readonly els: ReturnType<typeof queryWorkbenchElements>;
    readonly urlQuery: Record<string, string>;
  }>({
    appName: 'openclient-workbench',
    routes: WORKBENCH_ROUTES,
    navItems: WORKBENCH_NAV_ITEMS,
    viewRegistry: workbenchViewRegistry,
    registerShellComponents: () => registerComponentGroup('shell'),
    initTheme: () => { loadWorkbenchGlossary(); initWorkbenchTheme(); },
    getShellElements: (env) => env?.els ?? queryWorkbenchElements(),
    getInitialTargetId: (env) => env?.urlQuery['target'] || 'desktop-web',
    ensureComponentsForView,
    areComponentsLoadedForView,
    resolveView: (path) => resolveWorkbenchRoute(path).matched.view,
    onDisplaySync: () => refs.devTools?.sync(),
    onLeaveView: (prev) => {
      if (prev === 'player') unmountPlayer();
      if (prev === 'open-media') {
        elsRef?.viewHostEl?.querySelector<SbcSourceLauncher>('sbc-source-launcher')?.stop?.();
      }
    },
    onUtilityState: () =>
      readWorkbenchUtilityState({
        layoutInspectorEl: elsRef?.layoutInspectorEl ?? null,
        devTools: refs.devTools ?? { isOpen: () => false },
        profileName: refs.activeBackend?.profiles[0]?.name,
      }),
  });

  const pipeline = createSpaBootPipeline({
    env: () => {
      const els = queryWorkbenchElements();
      elsRef = els;
      return { els, urlQuery: parseQuery(window.location.search) };
    },
    ...preset,
    start: async ({ env, services, mounted, onDispose }) => {
      if (!env || !services || !mounted) return;
      await startWorkbench({
        env,
        services,
        mounted,
        refs,
        onDispose,
        disposePipeline: () => pipeline.dispose(),
        unmountPlayer,
      });
    },
  });

  await pipeline.boot();
};
