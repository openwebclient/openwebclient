import type {
  ClientRouter,
  PlaybackEngine,
  ReactiveStore,
} from '../src/index.ts';
import type { WorkbenchSampleItem } from './sampleItems.ts';
import {
  dispatchWorkbenchPlayerAction,
  type WorkbenchPlayerActionDetail,
} from './playerCommands.ts';

/** Dependencies injected into `bindWorkbenchEvents` to wire DOM and CustomElement events cleanly. */
export interface BindWorkbenchEventsOptions {
  router: ClientRouter;
  store: ReactiveStore;
  getPlayer: () => PlaybackEngine;
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  getStreamLoaded: () => boolean;
  setSearchQuery: (q: string) => void;
  openDetails: (item: WorkbenchSampleItem) => void;
  playItem: (item: WorkbenchSampleItem) => Promise<void>;
  onUtilityAction: (action: string) => void;
  onSelectCategory: (category: string) => void;
  onSelectScale?: (scale: number) => void;
  onSelectComic: (comicId: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onPageHide: () => void;
  renderState: () => void;
  browseFilters: HTMLElement | null;
  browseScale?: HTMLElement | null;
  comicPicker: HTMLElement | null;
}

/** Wires all workbench CustomElement, category filter, comic picker, keyboard, and page-lifecycle listeners. */
export function bindWorkbenchEvents(opts: BindWorkbenchEventsOptions): void {
  document.addEventListener('sbc-navigate', (e) => {
    opts.router.navigate((e as CustomEvent<{ path?: string }>).detail?.path || '/');
    opts.renderState();
  });

  document.addEventListener('sbc-nav-utility', (e) => {
    const action = (e as CustomEvent<{ action?: string }>).detail?.action;
    if (action) opts.onUtilityAction(action);
  });

  document.addEventListener('sbc-hero-action', async (e) => {
    const detail = (e as CustomEvent<{ action?: string; item?: WorkbenchSampleItem }>).detail;
    if (!detail?.item) return;

    if (detail.action === 'play') {
      await opts.playItem(detail.item);
    } else if (detail.action === 'details') {
      opts.openDetails(detail.item);
    } else if (detail.action === 'watchlist') {
      opts.store.dispatch('WATCHLIST/TOGGLE', detail.item);
      opts.store.dispatch('NOTIFICATION/PUSH', { message: `Updated My List: ${detail.item.title}` });
      opts.renderState();
    }
  });

  document.addEventListener('sbc-select-item', (e) => {
    const detail = (e as CustomEvent<{ item?: WorkbenchSampleItem }>).detail;
    if (!detail?.item) return;

    opts.openDetails(detail.item);
  });

  document.addEventListener('sbc-details-action', async (e) => {
    const detail = (e as CustomEvent<{ action?: string; item?: { id?: string; collectionItems?: Array<{ id: string }> } }>).detail;
    if (!detail?.item) return;

    const pool = opts.getActiveItems();
    const firstColId = detail.item.collectionItems?.[0]?.id;
    const match = pool.find((entry) => entry.id === detail.item?.id || (firstColId && entry.id === firstColId));
    if (!match) return;

    if (detail.action === 'play') {
      await opts.playItem(match);
    } else if (detail.action === 'watchlist') {
      opts.store.dispatch('WATCHLIST/TOGGLE', match);
      opts.store.dispatch('NOTIFICATION/PUSH', { message: `Updated My List: ${match.title}` });
      opts.renderState();
    }
  });

  document.addEventListener('sbc-select-episode', async (e) => {
    const detail = (e as CustomEvent<{ item?: { id?: string }; episode?: Record<string, unknown> }>).detail;
    const match = opts.getActiveItems().find((entry) => entry.id === detail?.item?.id);
    if (!match) return;

    const ep = detail?.episode;
    if (ep && typeof ep['id'] === 'string' && typeof ep['streamUrl'] === 'string') {
      await opts.playItem({
        ...match,
        id: ep['id'],
        title: `${match.title} — ${String(ep['title'] || ep['id'])}`,
        streamUrl: ep['streamUrl'],
        streamFormat: (String(ep['streamFormat'] || match.streamFormat) as 'dash' | 'hls' | 'direct'),
        durationSec: typeof ep['durationSec'] === 'number' ? ep['durationSec'] : match.durationSec,
      });
      return;
    }

    await opts.playItem(match);
  });

  document.addEventListener('sbc-livetv-action', async (e) => {
    const detail = (e as CustomEvent<{ action?: string; channelId?: string; streamUrl?: string; name?: string }>).detail;
    if (detail?.action !== 'tune' || !detail.streamUrl) return;

    await opts.playItem({
      id: detail.channelId || 'live-iptv',
      title: detail.name || 'Live IPTV Channel',
      kind: 'LIVE IPTV',
      category: 'live',
      rating: 'NR',
      year: 2026,
      durationSec: 0,
      durationLabel: 'LIVE',
      isLive: true,
      streamUrl: detail.streamUrl,
      streamFormat: 'hls',
      synopsis: 'Live 24/7 public IPTV HLS broadcast stream played natively via OpenClient Shaka Player.',
    });
  });

  document.addEventListener('sbc-search', (e) => {
    opts.setSearchQuery((e as CustomEvent<{ query?: string }>).detail?.query ?? '');
    opts.renderState();
  });

  document.addEventListener('sbc-player-action', async (e) => {
    const active = opts.getActiveItems()[0];
    await dispatchWorkbenchPlayerAction(
      opts.getPlayer(),
      (e as CustomEvent<WorkbenchPlayerActionDetail>).detail,
      opts.getStreamLoaded,
      async () => {
        if (active) await opts.playItem(active);
      },
    );
    opts.renderState();
  });

  document.addEventListener('sbc-player-ended', async (e) => {
    const detail = (e as CustomEvent<{ autoplayNext?: boolean; isLive?: boolean }>).detail;
    if (!detail?.autoplayNext || detail.isLive) return;

    const upNext = opts.getPlayer().getState().upNextItem as WorkbenchSampleItem | null | undefined;
    if (upNext) await opts.playItem(upNext);
  });

  document.addEventListener('sbc-setting-change', (e) => {
    const detail = (e as CustomEvent<{ key?: string; value?: unknown }>).detail;
    if (detail?.key) opts.store.dispatch('SETTINGS/UPDATE', { [detail.key]: detail.value });
    opts.renderState();
  });

  document.addEventListener('sbc-dismiss-notification', (e) => {
    const detail = (e as CustomEvent<{ id?: string }>).detail;
    if (detail?.id) opts.store.dispatch('NOTIFICATION/DISMISS', detail.id);
    opts.renderState();
  });

  opts.browseFilters?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-category]');
    if (btn?.dataset['category']) opts.onSelectCategory(btn.dataset['category']);
  });

  opts.browseScale?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-scale]');
    const n = Number(btn?.dataset['scale']);
    if (Number.isFinite(n) && n >= 0) opts.onSelectScale?.(n);
  });

  opts.comicPicker?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-comic]');
    if (btn?.dataset['comic']) opts.onSelectComic(btn.dataset['comic']);
  });

  window.addEventListener('keydown', opts.onKeyDown);
  window.addEventListener('pagehide', opts.onPageHide);
  window.addEventListener('pageshow', () => {
    opts.router.resolveCurrent();
    opts.renderState();
  });
}
