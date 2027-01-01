import { parseQuery } from '@build-once-spa/client-router';
import { createMediaAppBoot } from '@openwebclient/app-kit/app';
import { APP_VIEW_ID, COMPONENT_GROUP_ID, type AppViewId } from '@openwebclient/app-kit/routing';
import { createAppOpsSignalsClient } from '@openwebclient/app-kit/shell';
import type { OpsSignalsClient } from '@openwebclient/core';
import { getDefaultViewportReclaimer } from '@openwebclient/core/memory';
import { SIDE_NAV_PROFILE_MODE } from '@openwebclient/data-types/account';
import { DeployedDeviceKey } from '@openwebclient/device-profiles';
import { getComponentMemoryStats } from '@openwebclient/ui-kit/dom-utils';
import type { SbcSourceLauncher } from '@openwebclient/ui-player-chrome';
import { registerComponentGroup } from '#src/components/lazyRegistry.js';
import type { WorkbenchDomElements, WorkbenchViewRenderContext } from '../shared/index.ts';
import { loadWorkbenchGlossary } from './appBootHelpers.ts';
import { queryWorkbenchElements, unmountPlayerFromSlot } from './appElements.ts';
import { WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES } from './routes.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { readWorkbenchUtilityState } from './workbenchUtilityAction.ts';
import { startWorkbench, type WorkbenchBootRefs } from './controllers/workbenchStart.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

interface WorkbenchBootEnv {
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

  let els: WorkbenchDomElements | null = null;
  const getOrQueryElements = (): WorkbenchDomElements => (els ??= queryWorkbenchElements());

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
    env: () => ({ urlQuery: parseQuery(window.location.search) }),
    registerShellComponents: () => registerComponentGroup(COMPONENT_GROUP_ID.SHELL),
    initTheme: () => { loadWorkbenchGlossary(); initWorkbenchTheme(); },
    getShellElements: () => getOrQueryElements(),
    getInitialTargetId: (env) => env?.urlQuery['target'] || DeployedDeviceKey.DESKTOP_WEB,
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
    onLeaveView: (prev) => {
      const viewHostEl = els?.viewHostEl ?? null;
      if (prev === APP_VIEW_ID.PLAYER) unmountPlayer(viewHostEl);
      if (prev === APP_VIEW_ID.OPEN_MEDIA) {
        viewHostEl?.querySelector<SbcSourceLauncher>(SBC_TAGS.SOURCE_LAUNCHER)?.stop?.();
      }
    },
    onUtilityState: () => ({
      ...readWorkbenchUtilityState({
        layoutInspectorEl: els?.layoutInspectorEl ?? null,
        devTools: refs.devTools ?? { isOpen: () => false },
        profileName: refs.activeBackend?.profiles[0]?.name,
      }),
      profileMode: SIDE_NAV_PROFILE_MODE.MENU,
    }),
    start: async ({ env, services, mounted, onDispose }) => {
      if (!env || !services || !mounted) return;
      const resolvedEls = getOrQueryElements();
      await startWorkbench({
        env: { els: resolvedEls, urlQuery: env.urlQuery },
        services,
        mounted,
        refs,
        onDispose,
        unmountPlayer: () => unmountPlayer(resolvedEls.viewHostEl),
      });
    },
  });

  await pipeline.boot();
};
