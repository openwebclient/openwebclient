import { parseQuery } from '@build-once-spa/client-router';
import { createMediaAppBoot } from '@openwebclient/app-kit/app';
import type { AppViewId } from '@openwebclient/app-kit/routing';
import { createAppOpsSignalsClient } from '@openwebclient/app-kit/shell';
import type { OpsSignalsClient } from '@openwebclient/core';
import { getDefaultViewportReclaimer } from '@openwebclient/core/memory';
import { SIDE_NAV_PROFILE_MODE } from '@openwebclient/data-types/account';
import { getComponentMemoryStats } from '@openwebclient/ui-kit/dom-utils';
import type { SbcSourceLauncher } from '@openwebclient/ui-player-chrome';
import { registerComponentGroup } from '#src/components/lazyRegistry.js';
import type { WorkbenchViewRenderContext } from '../shared/index.ts';
import { loadWorkbenchGlossary } from './appBootHelpers.ts';
import { queryWorkbenchElements, unmountPlayerFromSlot } from './appElements.ts';
import { WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES } from './routes.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { readWorkbenchUtilityState } from './workbenchUtilityAction.ts';
import { startWorkbench, type WorkbenchBootRefs } from './controllers/workbenchStart.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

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

  const pipeline = createMediaAppBoot<WorkbenchBootEnv, WorkbenchViewRenderContext, AppViewId, OpsSignalsClient>({
    appName: 'openclient-workbench',
    routes: WORKBENCH_ROUTES,
    navItems: WORKBENCH_NAV_ITEMS,
    env: () => ({ els: queryWorkbenchElements(), urlQuery: parseQuery(window.location.search) }),
    registerShellComponents: () => registerComponentGroup('shell'),
    initTheme: () => { loadWorkbenchGlossary(); initWorkbenchTheme(); },
    getShellElements: (env) => env?.els ?? queryWorkbenchElements(),
    getInitialTargetId: (env) => env?.urlQuery['target'] || 'desktop-web',
    createTelemetry: ({ appName, targetId }) => {
      const getMountedCount = () => getComponentMemoryStats().mountedCount;
      const getReclaimedCount = () => getDefaultViewportReclaimer().getStats().reclaimedCount;
      const { opsSignals } = createAppOpsSignalsClient({
        app: appName,
        targetId,
        getMountedCount,
        getReclaimedCount,
      });
      return { opsSignals, getMountedCount, getReclaimedCount };
    },
    onDisplaySync: () => refs.devTools?.sync(),
    onLeaveView: (prev, _next, env) => {
      if (prev === 'player') unmountPlayer(env?.els.viewHostEl ?? null);
      if (prev === 'open-media') {
        env?.els.viewHostEl?.querySelector<SbcSourceLauncher>(SBC_TAGS.SOURCE_LAUNCHER)?.stop?.();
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
