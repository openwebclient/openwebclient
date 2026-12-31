import { escapeHtml } from './domGuards.ts';
import type { ShortcutBinding, ShortcutGroup, ShortcutOverlayRow } from './types.ts';

const KEY_LABELS: Readonly<Record<string, string>> = {
  ' ': 'Space', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
};

const formatKeyBadge = (key: string): string => {
  return KEY_LABELS[key] ?? (key.length === 1 && /^[a-z]$/.test(key) ? key.toUpperCase() : key);
};

/** Returns `true` when the provided `matchMedia` probe reports `prefers-reduced-motion: reduce`. */
export const prefersReducedMotion = (matchMediaFn?: (query: string) => { matches: boolean }): boolean => {
  return matchMediaFn ? Boolean(matchMediaFn('(prefers-reduced-motion: reduce)')?.matches) : false;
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
