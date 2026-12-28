import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcDevToolsOverlay } from '@openwebclient/ui-chrome';
import { bindAppDevToolsEvents } from '../devToolsEvents.ts';

describe('app-kit/devtools/devToolsEvents', () => {
  it('dispatches all sbc-devtools-* events to callbacks and removes listeners on teardown', () => {
    const prevDoc = globalThis.document;
    const listeners = new Map<string, Set<EventListener>>();
    Reflect.set(globalThis, 'document', {
      addEventListener(type: string, fn: EventListener) {
        const set = listeners.get(type) ?? new Set();
        set.add(fn);
        listeners.set(type, set);
      },
      removeEventListener(type: string, fn: EventListener) {
        listeners.get(type)?.delete(fn);
      },
    });

    try {
      const overlayHolder: object = { el: new SbcDevToolsOverlay() };
      const overlay: SbcDevToolsOverlay = Reflect.get(overlayHolder, 'el');
      const flags: Record<string, boolean> = {};
      const calls: string[] = [];

      const off = bindAppDevToolsEvents({
        flags,
        overlay,
        sync: () => calls.push('sync'),
        onSelectTheme: (t) => calls.push(`theme:${t}`),
        onSelectTarget: (t) => calls.push(`target:${t}`),
        onSelectBackend: (f) => calls.push(`source:${f}`),
        onToggleLayoutStrict: (v) => calls.push(`strict:${v}`),
        onSelectLayoutMode: (m) => calls.push(`mode:${m}`),
        onSelectLayoutScale: (s) => calls.push(`scale:${s}`),
        onToggleOpen: (o) => calls.push(`open:${o}`),
      });

      const fire = (type: string, detail: Record<string, unknown>) => {
        for (const fn of listeners.get(type) ?? []) fn(new CustomEvent(type, { detail }));
      };

      fire('sbc-devtools-flag-toggle', { key: 'strictBinding', value: false });
      fire('sbc-devtools-layout-strict-change', { strictBinding: true });
      fire('sbc-devtools-layout-mode-change', { mode: 'tv-10ft' });
      fire('sbc-devtools-layout-scale-change', { scale01: 0.5 });
      fire('sbc-devtools-theme-change', { themeId: 'golden-wind' });
      fire('sbc-devtools-target-change', { targetId: 'mobile-web' });
      fire('sbc-devtools-source-change', { flavor: 'ott' });
      fire('sbc-devtools-toggle', { open: true });

      assert.equal(flags['strictBinding'], false);
      assert.ok(calls.includes('theme:golden-wind'));
      assert.ok(calls.includes('source:ott'));
      assert.ok(calls.includes('open:true'));

      off();
      assert.equal(listeners.get('sbc-devtools-toggle')?.size, 0);
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
