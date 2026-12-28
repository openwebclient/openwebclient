import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyDisplayTheme,
  DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  LIGHT_THEME_CSS_VARIABLES,
  resolveInitialTheme,
  SBC_LIGHT_THEME_CSS,
  toggleTheme,
} from '../displayTheme.ts';

describe('theme/displayTheme', () => {
  it('resolves, applies, persists, and toggles Dark <-> Light display themes cleanly', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
    };
    const props = new Map<string, string>();
    const attrs = new Map<string, string>();
    const styles = new Map<string, { id: string; textContent: string }>();
    const fakeRoot = {
      style: {
        setProperty: (k: string, v: string) => { props.set(k, v); },
        removeProperty: (k: string) => { props.delete(k); },
      },
      getAttribute: (k: string) => attrs.get(k) ?? null,
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
      ownerDocument: {
        getElementById: (id: string) => styles.get(id) ?? null,
        createElement: () => ({ id: '', textContent: '' }),
        head: { appendChild: (el: { id: string; textContent: string }) => { styles.set(el.id, el); } },
      },
    };

    assert.equal(DEFAULT_DISPLAY_THEME_STORAGE_KEY, 'openclient-theme');
    assert.ok(SBC_LIGHT_THEME_CSS.includes(':root[data-theme="light"], :host([data-theme="light"])'));
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-canvas'], '#f8fafc');
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-surface'], '#ffffff');
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-text'], '#0f172a');
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-glass'], 'rgba(255, 255, 255, 0.88)');
    assert.equal(LIGHT_THEME_CSS_VARIABLES['--sbc-rim'], 'inset 0 1px 0 rgba(255, 255, 255, 0.9)');

    assert.equal(resolveInitialTheme('custom-theme', { storage, matchMedia: () => ({ matches: false }) }), 'dark');
    assert.equal(resolveInitialTheme('custom-theme', { storage, matchMedia: () => ({ matches: true }) }), 'light');
    assert.equal(
      resolveInitialTheme('custom-theme', {
        storage: { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } },
        matchMedia: () => ({ matches: true }),
      }),
      'light',
    );

    const lightMode = applyDisplayTheme('light', 'custom-theme', { storage, targetRoot: fakeRoot });
    assert.equal(lightMode, 'light');
    assert.equal(attrs.get('data-theme'), 'light');
    assert.equal(props.get('color-scheme'), 'light');
    assert.equal(props.get('--sbc-canvas'), '#f8fafc');
    assert.equal(store.get('custom-theme'), 'light');
    assert.equal(resolveInitialTheme('custom-theme', { storage, matchMedia: () => ({ matches: false }) }), 'light');
    assert.ok(styles.get('sbc-display-theme-sheet')?.textContent?.includes('--sbc-canvas: #f8fafc;'));

    const toggledDark = toggleTheme('custom-theme', { storage, targetRoot: fakeRoot });
    assert.equal(toggledDark, 'dark');
    assert.equal(attrs.get('data-theme'), 'dark');
    assert.equal(props.get('color-scheme'), 'dark');
    assert.equal(props.has('--sbc-canvas'), false);
    assert.equal(store.get('custom-theme'), 'dark');

    assert.equal(toggleTheme('custom-theme', { storage, targetRoot: fakeRoot }), 'light');
    assert.equal(
      applyDisplayTheme('dark', 'custom-theme', {
        storage,
        targetRoot: fakeRoot,
        darkFallbackVariables: { '--sbc-canvas': '#0b0c10' },
      }),
      'dark',
    );
    assert.equal(props.get('--sbc-canvas'), '#0b0c10');
  });
});
