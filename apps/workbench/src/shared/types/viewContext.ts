import type { AppViewId } from '@openwebclient/app-kit/routing';
import type { ClientRouter, ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { DeviceContext, InputManager } from '@openwebclient/platform';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import type { WorkbenchBackendSnapshot } from './backend.ts';
import type { WorkbenchSampleItem } from './catalog.ts';
import type { WorkbenchDomElements } from './domElements.ts';
import type { GuidedTourController } from './guidedTour.ts';

/** Resolved view-rendering snapshot passed into each Workbench view renderer. */
export interface WorkbenchViewRenderContext {
  readonly view: AppViewId;
  readonly route: string;
  readonly params: Readonly<Record<string, string>>;
  readonly viewHost: HTMLElement | null;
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
  readonly openBackendConnectionFlow?: (() => void) | null;
}

/** View renderer contract for Workbench views. */
export type WorkbenchViewRenderer = (ctx: WorkbenchViewRenderContext) => void;
