import type { AppViewId, BoundRoute } from '../routing/index.ts';

const isElementLike = (v: EventTarget | null): v is Element =>
  v !== null && typeof v === 'object' && 'closest' in v && typeof v.closest === 'function';

/** Options for attaching pointer/focus route intent prefetching on `<sbc-side-nav>`. */
export interface RoutePrefetchOptions<TCtx = unknown, TView extends AppViewId = AppViewId> {
  readonly navEl?: { readonly shadowRoot?: ShadowRoot | null | undefined; addEventListener?: EventTarget['addEventListener'] | undefined } | null | undefined;
  readonly routes: ReadonlyArray<BoundRoute<TCtx, TView>>;
}

/**
 * Attaches delegated `mouseover` and `focusin` listeners on `navEl.shadowRoot` (or `navEl`)
 * to silently warm route view chunks and component groups on hover/focus intent.
 * Returns a cleanup callback that aborts all listeners.
 */
export const attachRoutePrefetch = <TCtx = unknown, TView extends AppViewId = AppViewId>(
  options: RoutePrefetchOptions<TCtx, TView>,
): (() => void) | null => {
  const nav = options.navEl;
  const target: { addEventListener: EventTarget['addEventListener'] } | null =
    nav?.shadowRoot ?? (nav && typeof nav.addEventListener === 'function' ? { addEventListener: nav.addEventListener.bind(nav) } : null);
  if (!target || typeof AbortController === 'undefined') return null;

  const controller = new AbortController();
  const prefetched = new Set<AppViewId>();

  const handleIntent = (ev: Event): void => {
    if (!isElementLike(ev.target)) return;
    const btn = ev.target.closest('button[data-path]');
    const path = btn?.getAttribute('data-path');
    if (!path) return;

    const match = options.routes.find((r) => r.path === path);
    if (!match || prefetched.has(match.view)) return;

    prefetched.add(match.view);
    void Promise.all([match.loadView(), match.ensureComponents?.()]).catch(() => {});
  };

  target.addEventListener('mouseover', handleIntent, { signal: controller.signal, passive: true });
  target.addEventListener('focusin', handleIntent, { signal: controller.signal, passive: true });
  return () => { controller.abort(); };
};
