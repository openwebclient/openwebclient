import type {
  ClientRouter,
  ClientState,
  DeviceContext,
  EventBus,
  InputManager,
  PlaybackEngine,
  ReactiveStore,
  SbcVideoPlayer,
} from '#src/index.js';
import type { WorkbenchBackendSnapshot } from './backend.ts';
import type { WorkbenchSampleItem } from './catalog.ts';
import type { WorkbenchDomElements } from './domElements.ts';
import type { GuidedTourController } from './guidedTour.ts';

/** Canonical 1:1 view/panel identifier union for all Workbench routes. */
export type WorkbenchViewId =
  | 'home'
  | 'browse'
  | 'live-tv'
  | 'open-media'
  | 'comics'
  | 'reader'
  | 'details'
  | 'library'
  | 'player'
  | 'search'
  | 'watchlist'
  | 'profiles'
  | 'settings';

/** Resolved view-rendering snapshot passed into each 1-file-per-route Workbench view renderer. */
export interface WorkbenchViewRenderContext {
  readonly route: string;
  readonly params: Readonly<Record<string, string>>;
  readonly els: WorkbenchDomElements;
  readonly router: ClientRouter;
  readonly store: ReactiveStore<ClientState>;
  readonly eventBus: EventBus;
  readonly guidedTour: GuidedTourController;
  readonly deviceContext: DeviceContext;
  readonly inputManager: InputManager;
  readonly player: PlaybackEngine;
  readonly activeItems: ReadonlyArray<WorkbenchSampleItem>;
  readonly activeBackend: WorkbenchBackendSnapshot | null;
  readonly activePlayingItem: WorkbenchSampleItem | null;
  readonly savedWatchlist: ReadonlyArray<WorkbenchSampleItem>;
  readonly activeCategory: string;
  readonly activeScale: number;
  readonly activeComicId: string;
  readonly searchQuery: string;
  readonly streamLoaded: boolean;
  readonly getActiveSeasonId: (itemId: string) => string | undefined;
  readonly requiresVirtualKeyboard: boolean;
  readonly ensurePlayerMounted: () => SbcVideoPlayer | null;
  readonly renderServerSwitcher?: ((host: HTMLElement) => void) | null;
}

/** Strict 1-file-per-route view renderer contract for Workbench panels. */
export type WorkbenchViewRenderer = (ctx: WorkbenchViewRenderContext) => void;
