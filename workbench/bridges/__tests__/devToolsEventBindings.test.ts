import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SbcDevToolsOverlay } from '#src/index.js';
import { asDomDouble } from '#test-harness';
import { bindDevToolsDocumentEvents } from '../devToolsEventBindings.ts';

describe('workbench/bridges/devToolsEventBindings', () => {
  it('wires document sbc-devtools-* CustomEvents to flag toggles and callbacks', () => {
    const listeners = new Map<string, (ev: Event) => void>();
    const prevDoc = globalThis.document;
    Reflect.set(globalThis, 'document', {
      addEventListener(type: string, fn: (ev: Event) => void) {
        listeners.set(type, fn);
      },
    });

    try {
      const flags: Record<string, boolean> = { skipIntro: true };
      const calls: string[] = [];
      let syncs = 0;
      const overlay = asDomDouble<SbcDevToolsOverlay>({ open: false });

      bindDevToolsDocumentEvents({
        flags,
        overlay,
        sync: () => { syncs += 1; },
        onSelectTheme: (id) => calls.push(`theme:${id}`),
        onSelectTarget: (id) => calls.push(`target:${id}`),
        onSelectBackend: (id) => calls.push(`backend:${id}`),
        onToggleLayoutStrict: (v) => calls.push(`strict:${String(v)}`),
        onSelectLayoutMode: (m) => calls.push(`mode:${m}`),
        onSelectLayoutScale: (s) => calls.push(`scale:${s}`),
        onToggleOpen: (open) => calls.push(`open:${String(open)}`),
      });

      listeners.get('sbc-devtools-flag-toggle')?.(new CustomEvent('sbc-devtools-flag-toggle', { detail: { key: 'skipIntro', value: false } }));
      listeners.get('sbc-devtools-theme-change')?.(new CustomEvent('sbc-devtools-theme-change', { detail: { themeId: 'golden-wind' } }));
      listeners.get('sbc-devtools-target-change')?.(new CustomEvent('sbc-devtools-target-change', { detail: { targetId: 'tizen' } }));
      listeners.get('sbc-devtools-source-change')?.(new CustomEvent('sbc-devtools-source-change', { detail: { flavor: 'ott' } }));
      listeners.get('sbc-devtools-layout-strict-change')?.(new CustomEvent('sbc-devtools-layout-strict-change', { detail: { strictBinding: false } }));
      listeners.get('sbc-devtools-layout-mode-change')?.(new CustomEvent('sbc-devtools-layout-mode-change', { detail: { mode: 'tv-10ft' } }));
      listeners.get('sbc-devtools-layout-scale-change')?.(new CustomEvent('sbc-devtools-layout-scale-change', { detail: { scale01: 0.75 } }));
      listeners.get('sbc-devtools-toggle')?.(new CustomEvent('sbc-devtools-toggle', { detail: { open: true } }));

      assert.equal(flags['skipIntro'], false);
      assert.equal(syncs, 7);
      assert.deepEqual(calls, [
        'theme:golden-wind',
        'target:tizen',
        'backend:ott',
        'strict:false',
        'mode:tv-10ft',
        'scale:0.75',
        'open:true',
      ]);
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
