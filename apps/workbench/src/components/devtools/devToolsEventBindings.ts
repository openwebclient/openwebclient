import {
  getEventDetailRecord,
  readRecordBoolean,
  readRecordNumber,
  readRecordString,
  type SbcDevToolsOverlay,
} from '#src/index.js';

/** Callbacks wired by `bindDevToolsDocumentEvents`. */
export interface DevToolsDocumentBindings {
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

/** Wires all `sbc-devtools-*` CustomEvents cleanly without unsafe casts. */
export function bindDevToolsDocumentEvents(ctx: DevToolsDocumentBindings): void {
  document.addEventListener('sbc-devtools-flag-toggle', (e) => {
    const detail = getEventDetailRecord(e);
    const key = readRecordString(detail, 'key');
    if (!key) return;

    const val = Boolean(detail?.['value']);
    ctx.flags[key] = val;
    if (key === 'strictBinding') ctx.onToggleLayoutStrict?.(val);
    ctx.sync();
  });

  document.addEventListener('sbc-devtools-layout-strict-change', (e) => {
    const enabled = Boolean(readRecordBoolean(getEventDetailRecord(e), 'strictBinding'));
    ctx.onToggleLayoutStrict?.(enabled);
    ctx.sync();
  });

  document.addEventListener('sbc-devtools-layout-mode-change', (e) => {
    const mode = readRecordString(getEventDetailRecord(e), 'mode');
    if (mode) { ctx.onSelectLayoutMode?.(mode); ctx.sync(); }
  });

  document.addEventListener('sbc-devtools-layout-scale-change', (e) => {
    const scale01 = readRecordNumber(getEventDetailRecord(e), 'scale01');
    if (scale01 !== undefined) { ctx.onSelectLayoutScale?.(scale01); ctx.sync(); }
  });

  document.addEventListener('sbc-devtools-theme-change', (e) => {
    const themeId = readRecordString(getEventDetailRecord(e), 'themeId');
    if (themeId) { ctx.onSelectTheme(themeId); ctx.sync(); }
  });

  document.addEventListener('sbc-devtools-target-change', (e) => {
    const targetId = readRecordString(getEventDetailRecord(e), 'targetId');
    if (targetId) { ctx.onSelectTarget(targetId); ctx.sync(); }
  });

  document.addEventListener('sbc-devtools-source-change', (e) => {
    const flavor = readRecordString(getEventDetailRecord(e), 'flavor');
    if (flavor) { ctx.onSelectBackend(flavor); ctx.sync(); }
  });

  document.addEventListener('sbc-devtools-toggle', (e) => {
    const open = Boolean(readRecordBoolean(getEventDetailRecord(e), 'open'));
    ctx.onToggleOpen?.(open, ctx.overlay);
  });
}
