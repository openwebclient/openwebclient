import { DISPLAY_LAYOUT_QUERY_MODE } from '../layout/displayEnums.ts';
import type { DisplayNavChrome, ResolvedDisplayLayout } from '../layout/types.ts';
import type { SbcSideNav, SideNavLayout } from '@openwebclient/ui-kit/primitives/index';
import type { DevToolsOptionItem } from '../devtools/SbcDevToolsOverlay.ts';

const DEFAULT_NOTIFICATION_AUTO_DISMISS_MS = 5000;

/** Canonical Display Matrix mode options shared by Workbench and composer DevTools drawers. */
export const SHELL_LAYOUT_MODE_OPTIONS: ReadonlyArray<DevToolsOptionItem> = Object.freeze([
  { id: DISPLAY_LAYOUT_QUERY_MODE.AUTO, label: 'Auto (Matrix)' }, { id: 'mobile-compact', label: 'Mobile Compact' },
  { id: 'mobile-landscape', label: 'Mobile Landscape' }, { id: 'tablet-split', label: 'Tablet Split' },
  { id: 'desktop-standard', label: 'Desktop Standard' }, { id: 'desktop-wide', label: 'Desktop Wide' },
  { id: 'tv-compact', label: 'TV Compact' }, { id: 'tv-10ft', label: 'TV 10ft' },
]);

/** Side-navigation layout binding derived from a Display Matrix `navChrome` value. */
export interface SideNavBinding { readonly layout: SideNavLayout; readonly collapsible: boolean }
/** Controller tracking bounded per-toast auto-dismiss timers across UI renders. */
export interface NotificationAutoDismissController {
  sync(notifications: ReadonlyArray<{ id?: unknown }> | null | undefined): void;
  destroy(): void;
}
/** Options configuring bounded toast auto-dismiss timer synchronization. */
export interface NotificationAutoDismissOptions { readonly ms?: number; readonly dismiss: (id: string) => void }
/** Structural shell host subset mutated by `syncShellDisplayLayout`. */
export interface ShellContainerElementLike {
  readonly style: { maxWidth: string; marginInline: string; removeProperty(property: string): void };
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}
/** Structural DOM host contract accepted by `mountElement`. */
export interface MountHostElementLike<K extends keyof HTMLElementTagNameMap> {
  readonly ownerDocument: { createElement(tag: K): Partial<HTMLElementTagNameMap[K]> };
  appendChild(node: unknown): unknown;
}
/** Dependency bundle accepted by `handleShellNavUtilityAction` for `Lab ▾` toolbar events. */
export interface ShellUtilityActionDeps {
  readonly toggleTheme: () => void;
  readonly layoutInspectorEl?: { open: boolean } | null;
  readonly devTools: { isOpen(): boolean; close(): void; toggle(): void };
  readonly onInspectorOpen?: () => void;
  readonly renderView: () => void;
}

/** Maps a Display Matrix `navChrome` setting to `<sbc-side-nav>` `layout` and `collapsible` state. */
export const resolveSideNavBinding = (navChrome: DisplayNavChrome): SideNavBinding => {
  if (navChrome === 'collapsed-rail') return { layout: 'rail', collapsible: false };
  if (navChrome === 'bottom-bar') return { layout: 'bottom-bar', collapsible: false };
  if (navChrome === 'top-bar-drawer') return { layout: 'drawer', collapsible: true };
  return { layout: 'top-bar', collapsible: false };
};

/** Projects a resolved Display Matrix layout onto `.shell` and `<sbc-side-nav>`, including dogfood width bounds. */
export const syncShellDisplayLayout = (
  shellEl: ShellContainerElementLike | null,
  navEl: Pick<SbcSideNav, 'layout' | 'collapsible'> & Partial<Pick<HTMLElement, 'setAttribute'>> | null,
  layout: Pick<ResolvedDisplayLayout, 'navChrome' | 'strictBinding' | 'overrideSource' | 'isOverridden' | 'containerWidth'>,
): void => {
  const binding = resolveSideNavBinding(layout.navChrome);
  if (navEl) {
    navEl.layout = binding.layout;
    navEl.collapsible = binding.collapsible;
    navEl.setAttribute?.('layout', binding.layout);
  }
  if (!shellEl) return;

  shellEl.setAttribute('data-nav-layout', binding.layout);
  const overrideActive = !layout.strictBinding
    && (layout.isOverridden || layout.overrideSource === 'scale' || layout.overrideSource === 'api' || layout.overrideSource === 'query')
    && layout.containerWidth > 0;

  if (overrideActive) {
    shellEl.style.maxWidth = `${layout.containerWidth}px`;
    shellEl.style.marginInline = 'auto';
    shellEl.setAttribute('data-dogfood-preview', 'true');
  } else {
    shellEl.style.removeProperty('max-width');
    shellEl.style.removeProperty('margin-inline');
    shellEl.removeAttribute('data-dogfood-preview');
  }
};

/** Normalizes a toast auto-dismiss timeout in milliseconds (`0` disables auto-dismiss). */
export const resolveNotificationAutoDismissMs = (raw: unknown): number => {
  const num = Number(raw);
  return raw !== null && Number.isFinite(num) ? Math.max(0, Math.floor(num)) : DEFAULT_NOTIFICATION_AUTO_DISMISS_MS;
};

/** Synchronizes one auto-dismiss timeout per visible notification ID with deterministic `destroy()` cleanup. */
export const createNotificationAutoDismiss = (options: NotificationAutoDismissOptions): NotificationAutoDismissController => {
  const timeoutMs = resolveNotificationAutoDismissMs(options.ms);
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  return {
    sync(notifications): void {
      const active = new Set<string>();
      for (const item of notifications ?? []) {
        if (typeof item.id === 'string' && item.id) active.add(item.id);
      }
      for (const [id, timer] of timers) {
        if (!active.has(id)) { clearTimeout(timer); timers.delete(id); }
      }
      if (timeoutMs <= 0) return;

      for (const id of active) {
        if (timers.has(id)) continue;
        timers.set(id, setTimeout(() => { timers.delete(id); options.dismiss(id); }, timeoutMs));
      }
    },
    destroy(): void {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    },
  };
};

/** Handles unified `<sbc-side-nav>` utility actions (`toggle-theme`, `toggle-inspector`, `toggle-devtools`). */
export const handleShellNavUtilityAction = (action: string | undefined, deps: ShellUtilityActionDeps): boolean => {
  if (action === 'toggle-theme') deps.toggleTheme();
  else if (action === 'toggle-inspector' && deps.layoutInspectorEl) {
    if (deps.devTools.isOpen()) deps.devTools.close();
    deps.layoutInspectorEl.open = !deps.layoutInspectorEl.open;
    if (deps.layoutInspectorEl.open) deps.onInspectorOpen?.();
  } else if (action === 'toggle-devtools') {
    if (deps.layoutInspectorEl?.open) deps.layoutInspectorEl.open = false;
    deps.devTools.toggle();
  } else return false;

  deps.renderView();
  return true;
};

/** Creates, configures, and appends a DOM element to `host`, returning the created element. */
export const mountElement = <K extends keyof HTMLElementTagNameMap>(
  host: MountHostElementLike<K>,
  tag: K,
  init?: ((el: Partial<HTMLElementTagNameMap[K]>) => void) | Partial<HTMLElementTagNameMap[K]>,
): Partial<HTMLElementTagNameMap[K]> => {
  const el = host.ownerDocument.createElement(tag);
  if (typeof init === 'function') init(el);
  else if (init) Object.assign(el, init);
  host.appendChild(el);
  return el;
};
