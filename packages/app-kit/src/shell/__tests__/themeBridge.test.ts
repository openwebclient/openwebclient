import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcThemeToggle } from '@openwebclient/ui-chrome';
import { bindThemeToggle, initOpenClientTheme } from '../themeBridge.ts';

describe('app-kit/shell/themeBridge', () => {
  it('initializes preset and polarity from query string or fallback', () => {
    const def = initOpenClientTheme({ search: '?theme=light' });
    assert.ok(def.id.length > 0);
    const preset = initOpenClientTheme({ search: '?theme=midnight-cinema' });
    assert.equal(preset.id, 'midnight-cinema');
    const fb = initOpenClientTheme({ search: '' });
    assert.ok(fb.id.length > 0);
  });

  it('handles null toggle cleanly and dispatches sbc-theme-change callbacks', () => {
    bindThemeToggle(null);
    const listeners = new Map<string, Array<(ev: Event) => void>>();
    const toggleLike = {
      storageKey: '',
      addEventListener(type: string, fn: (ev: Event) => void) {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
    };
    const holder: object = { el: toggleLike };
    const toggleEl: SbcThemeToggle = Reflect.get(holder, 'el');
    bindThemeToggle(toggleEl);
    const seen: string[] = [];
    bindThemeToggle(toggleEl, (mode) => seen.push(mode), 'test-theme-key');
    assert.equal(toggleLike.storageKey, 'test-theme-key');

    for (const fn of listeners.get('sbc-theme-change') ?? []) {
      fn(new CustomEvent('sbc-theme-change', { detail: { mode: 'light' } }));
      fn(new CustomEvent('sbc-theme-change', { detail: { mode: 'invalid' } }));
    }
    assert.deepEqual(seen, ['light']);
  });
});
