import { parseQuery } from '@build-once-spa/client-router';
import { createMediaSpaBootPipeline } from '@openwebclient/app-kit/app';
import { SIDE_NAV_PROFILE_MODE } from '@openwebclient/data-types/account';
import type { SbcSourceLauncher } from '@openwebclient/ui-player-chrome';
import { areComponentsLoadedForView, ensureComponentsForView, registerComponentGroup } from '#src/components/lazyRegistry.js';
import { loadWorkbenchGlossary } from './appBootHelpers.ts';
import { queryWorkbenchElements, unmountPlayerFromSlot } from './appElements.ts';
import { resolveWorkbenchRoute, WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES } from './routes.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { workbenchViewRegistry } from './viewRegistry.ts';
import { readWorkbenchUtilityState } from './workbenchUtilityAction.ts';
import { startWorkbench, type WorkbenchBootRefs } from './controllers/workbenchStart.ts';

interface WorkbenchBootEnv {
  readonly els: ReturnType<typeof queryWorkbenchElements>;
  readonly urlQuery: Record<string, string>;
}

/** Initializes and mounts the OpenClient Component Workbench SPA on `@build-once-spa/app-boot`. */
export const bootWorkbench = async (): Promise<void> => {
  const refs: WorkbenchBootRefs = {
    activeBackend: null,
    playerEl: null,
    streamLoaded: false,
    devTools: null,
    player: null,
  };

  const unmountPlayer = (viewHostEl: HTMLElement | null): void => {
    refs.playerEl = unmountPlayerFromSlot(
      viewHostEl?.querySelector<HTMLElement>('#player-slot') ?? null,
      refs.playerEl,
    );
    refs.streamLoaded = false;
    refs.player?.pause?.();
  };

  const pipeline = createMediaSpaBootPipeline<WorkbenchBootEnv>({
    appName: 'openclient-workbench',
    routes: WORKBENCH_ROUTES,
    navItems: WORKBENCH_NAV_ITEMS,
    viewRegistry: workbenchViewRegistry,
    env: () => ({ els: queryWorkbenchElements(), urlQuery: parseQuery(window.location.search) }),
    registerShellComponents: () => registerComponentGroup('shell'),
    initTheme: () => { loadWorkbenchGlossary(); initWorkbenchTheme(); },
    getShellElements: (env) => env?.els ?? queryWorkbenchElements(),
    getInitialTargetId: (env) => env?.urlQuery['target'] || 'desktop-web',
    ensureComponentsForView,
    areComponentsLoadedForView,
    resolveView: (path) => resolveWorkbenchRoute(path).matched.view,
    onDisplaySync: () => refs.devTools?.sync(),
    onLeaveView: (prev, _next, env) => {
      if (prev === 'player') unmountPlayer(env?.els.viewHostEl ?? null);
      if (prev === 'open-media') {
        env?.els.viewHostEl?.querySelector<SbcSourceLauncher>('sbc-source-launcher')?.stop?.();
      }
    },
    onUtilityState: (_opts, env) => ({
      ...readWorkbenchUtilityState({
        layoutInspectorEl: env?.els.layoutInspectorEl ?? null,
        devTools: refs.devTools ?? { isOpen: () => false },
        profileName: refs.activeBackend?.profiles[0]?.name,
      }),
      profileMode: SIDE_NAV_PROFILE_MODE.MENU,
    }),
    start: async ({ env, services, mounted, onDispose }) => {
      if (!env || !services || !mounted) return;
      await startWorkbench({
        env,
        services,
        mounted,
        refs,
        onDispose,
        unmountPlayer: () => unmountPlayer(env.els.viewHostEl),
      });
    },
  });

  await pipeline.boot();
};
