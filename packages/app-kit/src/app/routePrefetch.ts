import { ALL_APP_ROUTES, APP_ROUTE_MANIFEST, type AppRouteMeta, type AppViewId, type TieredViewRegistry } from '../routing/index.ts';

const isElementLike = (v: EventTarget | null): v is Element =>
  v !== null && typeof v === 'object' && 'closest' in v && typeof v.closest === 'function';

const isAppViewId = (view: string): view is AppViewId => view in APP_ROUTE_MANIFEST;

/** Options for attaching pointer/focus route intent prefetching on `<sbc-side-nav>`. */
export interface RoutePrefetchOptions<TCtx = unknown> {
  readonly navEl?: { readonly shadowRoot?: ShadowRoot | null | undefined; addEventListener?: EventTarget['addEventListener'] | undefined } | null | undefined;
  readonly routes?: ReadonlyArray<AppRouteMeta> | undefined;
  readonly viewRegistry: TieredViewRegistry<TCtx>;
  readonly ensureComponentsForView?: ((view: AppViewId) => Promise<unknown>) | undefined;
}

/**
 * Attaches delegated `mouseover` and `focusin` listeners on `navEl.shadowRoot` (or `navEl`)
 * to silently warm route view chunks and component groups on hover/focus intent.
 * Returns a cleanup callback that aborts all listeners.
 */
export const attachRoutePrefetch = <TCtx = unknown>(options: RoutePrefetchOptions<TCtx>): (() => void) | null => {
  const nav = options.navEl;
  const target: { addEventListener: EventTarget['addEventListener'] } | null =
    nav?.shadowRoot ?? (nav && typeof nav.addEventListener === 'function' ? { addEventListener: nav.addEventListener.bind(nav) } : null);
  if (!target || typeof AbortController === 'undefined') return null;

  const controller = new AbortController();
  const routes = options.routes ?? ALL_APP_ROUTES;
  const prefetched = new Set<AppViewId>();

  const handleIntent = (ev: Event): void => {
    if (!isElementLike(ev.target)) return;
    const btn = ev.target.closest('button[data-path]');
    const path = btn?.getAttribute('data-path');
    if (!path) return;

    const match = routes.find((r) => r.path === path);
    if (!match || !isAppViewId(match.view) || prefetched.has(match.view)) return;

    prefetched.add(match.view);
    void Promise.all([options.viewRegistry.load(match.view), options.ensureComponentsForView?.(match.view)]).catch(() => {});
  };

  target.addEventListener('mouseover', handleIntent, { signal: controller.signal, passive: true });
  target.addEventListener('focusin', handleIntent, { signal: controller.signal, passive: true });
  return () => { controller.abort(); };
};
