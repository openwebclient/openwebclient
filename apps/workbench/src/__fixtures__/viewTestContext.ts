import {
  createClientRouter,
  createDeviceContext,
  createEventBus,
  createInputManager,
  createPlaybackEngine,
  createReactiveStore,
} from '#src/index.js';
import { asDomDouble } from '#test-harness';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import type { WorkbenchViewRenderContext } from '../shared/index.ts';

type WorkbenchDomElements = WorkbenchViewRenderContext['els'];

/** Options accepted by `createViewTestContext` allowing partial `els` overrides. */
export type ViewTestContextOverrides = Omit<Partial<WorkbenchViewRenderContext>, 'els'> & {
  readonly els?: Partial<WorkbenchDomElements>;
};

/** Builds a lightweight `WorkbenchViewRenderContext` with sensible null DOM defaults for unit tests. */
export const createViewTestContext = (overrides: ViewTestContextOverrides = {}): WorkbenchViewRenderContext => {
  const eventBus = createEventBus();
  const store = createReactiveStore({ eventBus });
  const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
  const inputManager = createInputManager({ eventBus, deviceContext });
  const player = createPlaybackEngine({ deviceContext, eventBus, store });
  const router = createClientRouter({
    eventBus,
    routes: WORKBENCH_ROUTES,
    runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
  });

  const els = asDomDouble<WorkbenchDomElements>({
    shellEl: null, navEl: null, heroEl: null, continueEl: null, animeEl: null, combatEl: null,
    scifiEl: null, noirEl: null, docsEl: null, musicEl: null, browseEl: null, browseFiltersEl: null,
    browseScaleEl: null, comicPickerEl: null, bookReaderEl: null, watchlistEl: null, watchlistEmptyEl: null,
    searchViewEl: null, profilesEl: null, detailsEl: null, libraryDetailsEl: null, playerHeadingEl: null,
    playerSubEl: null, playerSlot: null, sourceLauncherEl: null, liveTvGuideEl: null, settingsEl: null,
    serverSwitcherEl: null, notifEl: null, devToolsEl: null, layoutInspectorEl: null, rolePanelEl: null, guidedTourEl: null,
    diagEl: null, deviceCapEl: null, backendCapEl: null, panels: [],
    ...overrides.els,
  });

  return {
    route: '/',
    params: {},
    router,
    store,
    eventBus,
    guidedTour: {
      completeStep: () => false,
      dismiss() {},
      reopen() {},
      getState: () => ({ completedSteps: [], completedCount: 0, totalCount: 3, dismissed: false, allDone: false }),
    },
    deviceContext,
    inputManager,
    player,
    activeItems: SAMPLE_ITEMS,
    activeBackend: null,
    activePlayingItem: SAMPLE_ITEMS[0] ?? null,
    savedWatchlist: [],
    activeCategory: 'all',
    activeScale: 0,
    activeComicId: '',
    searchQuery: '',
    streamLoaded: false,
    getActiveSeasonId: () => undefined,
    requiresVirtualKeyboard: false,
    ensurePlayerMounted: () => null,
    ...overrides,
    els,
  };
};
