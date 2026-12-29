import { escapeHtml, isKeyboardEventLike } from '@openwebclient/ui-kit/dom-utils';
import { detectReducedMotion } from '@openwebclient/ui-kit/platform';
import type {
  ShortcutBinding, ShortcutGroup, ShortcutOverlayContainerLike, ShortcutOverlayOptions, ShortcutOverlayRow, ShortcutTargetLike,
} from './types.ts';

const KEY_LABELS: Readonly<Record<string, string>> = {
  ' ': 'Space', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
};

const formatKeyBadge = (key: string): string => {
  return KEY_LABELS[key] ?? (key.length === 1 && /^[a-z]$/.test(key) ? key.toUpperCase() : key);
};

/** Returns `true` when the platform prefers reduced motion. */
export const prefersReducedMotion = (matchMediaFn?: (query: string) => { matches: boolean }): boolean => {
  return matchMediaFn ? Boolean(matchMediaFn('(prefers-reduced-motion: reduce)')?.matches) : detectReducedMotion();
};

/** Groups shortcut bindings by category and merges duplicate actions onto shared rows. */
export const groupShortcutsByCategory = (bindings: ReadonlyArray<ShortcutBinding>): ReadonlyArray<ShortcutGroup> => {
  const byGroup = new Map<string, Map<string, { keys: string[]; description: string }>>();
  for (const b of bindings) {
    const groupName = b.group || 'General';
    let rows = byGroup.get(groupName);
    if (!rows) { rows = new Map(); byGroup.set(groupName, rows); }
    const existing = rows.get(b.action);
    const label = formatKeyBadge(b.key);
    if (existing) { if (!existing.keys.includes(label)) existing.keys.push(label); }
    else rows.set(b.action, { keys: [label], description: b.description });
  }
  return [...byGroup.entries()].map(([group, map]) => ({
    group,
    rows: [...map.entries()].map(([action, row]): ShortcutOverlayRow => ({ action, keys: row.keys, description: row.description })),
  }));
};

/** Renders accessible, grouped HTML markup for the keyboard shortcut help dialog. */
export const renderShortcutOverlayHtml = (
  groups: ReadonlyArray<ShortcutGroup>,
  options: { reducedMotion?: boolean; title?: string } = {},
): string => {
  const title = escapeHtml(options.title ?? 'Keyboard Shortcuts');
  const reduced = options.reducedMotion ? 'true' : 'false';
  const sections = groups.map((g) => {
    const rows = g.rows.map((r) => {
      const keys = r.keys.map((k) => `<kbd class="sbc-shortcut-key">${escapeHtml(k)}</kbd>`).join('<span class="sbc-shortcut-sep">/</span>');
      return `<div class="sbc-shortcut-row"><span class="sbc-shortcut-keys">${keys}</span><span class="sbc-shortcut-desc">${escapeHtml(r.description)}</span></div>`;
    }).join('');
    return `<section class="sbc-shortcut-group"><h3 class="sbc-shortcut-group-title">${escapeHtml(g.group)}</h3><div class="sbc-shortcut-list">${rows}</div></section>`;
  }).join('');
  return `<div class="sbc-shortcut-dialog" role="dialog" aria-modal="true" aria-label="Keyboard Shortcuts" data-reduced-motion="${reduced}"><div class="sbc-shortcut-header"><h2 class="sbc-shortcut-title">${title}</h2><button type="button" class="sbc-shortcut-close" data-cmd="close-shortcuts" aria-label="Close keyboard shortcuts">Close</button></div><div class="sbc-shortcut-groups">${sections}</div></div>`;
};

/** Accessible keyboard shortcut help overlay controller with reduced-motion and Escape support. */
export class ShortcutOverlayController {
  private opened = false;
  private destroyed = false;
  private closeButton: ShortcutTargetLike | null = null;
  private readonly container: ShortcutOverlayContainerLike | null;
  private readonly escapeTarget: ShortcutTargetLike | null;
  private readonly getBindingsFn: () => ReadonlyArray<ShortcutBinding>;
  private readonly matchMediaFn: ((query: string) => { matches: boolean }) | undefined;
  private readonly onToggle: ((open: boolean) => void) | undefined;

  private readonly onEscapeKeyDown = (ev: Event): void => {
    if (!this.opened || !isKeyboardEventLike(ev) || ev.key !== 'Escape') return;
    ev.preventDefault?.();
    ev.stopPropagation?.();
    this.close();
  };
  private readonly onCloseClick = (): void => { this.close(); };

  /** Creates a `ShortcutOverlayController`, initializes closed ARIA state, and binds Escape. */
  constructor(options: ShortcutOverlayOptions = {}) {
    this.container = options.container ?? null;
    this.escapeTarget = options.escapeTarget ?? (typeof document !== 'undefined' ? document : this.container);
    this.getBindingsFn = options.getBindings ?? (() => options.bindings ?? []);
    this.matchMediaFn = options.matchMedia;
    this.onToggle = options.onToggle;

    this.syncVisibility();
    this.escapeTarget?.addEventListener?.('keydown', this.onEscapeKeyDown);
  }

  /** Returns `true` when the shortcut help dialog is currently visible. */
  isOpen(): boolean { return this.opened; }
  /** Returns `true` when `prefers-reduced-motion: reduce` is active. */
  isReducedMotion(): boolean { return prefersReducedMotion(this.matchMediaFn); }

  /** Re-renders grouped shortcut rows into the overlay container. */
  render(): string {
    const html = renderShortcutOverlayHtml(groupShortcutsByCategory(this.getBindingsFn()), { reducedMotion: this.isReducedMotion() });
    if (this.container) {
      this.closeButton?.removeEventListener?.('click', this.onCloseClick);
      this.container.innerHTML = html;
      this.closeButton = this.container.querySelector?.('[data-cmd="close-shortcuts"]') ?? null;
      this.closeButton?.addEventListener?.('click', this.onCloseClick);
    }
    return html;
  }

  /** Opens the shortcut help overlay, refreshes its markup, and syncs ARIA attributes. */
  open(): boolean {
    if (this.destroyed) return false;
    this.opened = true;
    this.render();
    this.syncVisibility();
    this.onToggle?.(true);
    return true;
  }

  /** Closes the shortcut help overlay and syncs ARIA visibility attributes. */
  close(): boolean {
    if (this.destroyed || !this.opened) return false;
    this.opened = false;
    this.syncVisibility();
    this.onToggle?.(false);
    return true;
  }

  /** Toggles the shortcut help overlay open/closed and returns the resulting state. */
  toggle(): boolean {
    if (this.destroyed) return this.opened;
    return this.opened ? !this.close() : this.open();
  }

  /** Removes Escape/close listeners and prevents further state updates. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.escapeTarget?.removeEventListener?.('keydown', this.onEscapeKeyDown);
    this.closeButton?.removeEventListener?.('click', this.onCloseClick);
    this.closeButton = null;
  }

  private syncVisibility(): void {
    if (!this.container) return;
    this.container.setAttribute?.('role', 'dialog');
    this.container.setAttribute?.('aria-label', 'Keyboard Shortcuts');
    this.container.setAttribute?.('data-open', this.opened ? 'true' : 'false');

    this.container.setAttribute?.('data-reduced-motion', this.isReducedMotion() ? 'true' : 'false');
    this.container.setAttribute?.('aria-hidden', this.opened ? 'false' : 'true');
    if ('hidden' in this.container) this.container.hidden = !this.opened;
  }
}
