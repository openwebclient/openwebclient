import type { SbcDevToolsOverlay } from '@openwebclient/ui-chrome';
import {
  getEventDetailRecord,
  readRecordBoolean,
  readRecordNumber,
  readRecordString,
} from '@openwebclient/ui-kit';

/** Callbacks wired by `bindAppDevToolsEvents`. */
export interface AppDevToolsEventBindings {
  readonly flags: Record<string, boolean>;
  readonly overlay: SbcDevToolsOverlay;
  readonly sync: () => void;
  readonly onSelectTheme: (themeId: string) => void;
  readonly onSelectTarget: (targetId: string) => void;
  readonly onSelectBackend: (flavor: string) => void;
  readonly onToggleLayoutStrict?: ((enabled: boolean) => void) | undefined;
  readonly onSelectLayoutMode?: ((mode: string) => void) | undefined;
  readonly onSelectLayoutScale?: ((scale01: number) => void) | undefined;
  readonly onToggleOpen?: ((open: boolean, overlay: SbcDevToolsOverlay) => void) | undefined;
}

/** Wires all `sbc-devtools-*` CustomEvents cleanly without unsafe casts and returns an unsubscribe cleanup. */
export const bindAppDevToolsEvents = (ctx: AppDevToolsEventBindings): () => void => {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
    return () => {};
  }

  const listeners: Array<readonly [string, EventListener]> = [
    ['sbc-devtools-flag-toggle', (e) => {
      const detail = getEventDetailRecord(e);
      const key = readRecordString(detail, 'key');
      if (!key) return;

      const val = Boolean(detail?.['value']);
      ctx.flags[key] = val;
      if (key === 'strictBinding') ctx.onToggleLayoutStrict?.(val);
      ctx.sync();
    }],
    ['sbc-devtools-layout-strict-change', (e) => {
      const enabled = Boolean(readRecordBoolean(getEventDetailRecord(e), 'strictBinding'));
      ctx.onToggleLayoutStrict?.(enabled);
      ctx.sync();
    }],
    ['sbc-devtools-layout-mode-change', (e) => {
      const mode = readRecordString(getEventDetailRecord(e), 'mode');
      if (mode) { ctx.onSelectLayoutMode?.(mode); ctx.sync(); }
    }],
    ['sbc-devtools-layout-scale-change', (e) => {
      const scale01 = readRecordNumber(getEventDetailRecord(e), 'scale01');
      if (scale01 !== undefined) { ctx.onSelectLayoutScale?.(scale01); ctx.sync(); }
    }],
    ['sbc-devtools-theme-change', (e) => {
      const themeId = readRecordString(getEventDetailRecord(e), 'themeId');
      if (themeId) { ctx.onSelectTheme(themeId); ctx.sync(); }
    }],
    ['sbc-devtools-target-change', (e) => {
      const targetId = readRecordString(getEventDetailRecord(e), 'targetId');
      if (targetId) { ctx.onSelectTarget(targetId); ctx.sync(); }
    }],
    ['sbc-devtools-source-change', (e) => {
      const flavor = readRecordString(getEventDetailRecord(e), 'flavor');
      if (flavor) { ctx.onSelectBackend(flavor); ctx.sync(); }
    }],
    ['sbc-devtools-toggle', (e) => {
      const open = Boolean(readRecordBoolean(getEventDetailRecord(e), 'open'));
      ctx.onToggleOpen?.(open, ctx.overlay);
    }],
  ];

  for (const [ev, handler] of listeners) document.addEventListener(ev, handler);
  return () => {
    for (const [ev, handler] of listeners) document.removeEventListener?.(ev, handler);
  };
};
