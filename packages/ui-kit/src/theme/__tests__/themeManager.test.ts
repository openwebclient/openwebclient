import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { GOLDEN_WIND_THEME, MIDNIGHT_CINEMA_THEME, OBSIDIAN_SKY_THEME, SOLAR_ANIME_THEME } from '../presets.ts';
import {
  applyTheme,
  composeTheme,
  getActiveTheme,
  listThemePresets,
  renderThemeStyleSheet,
  resetThemeManager,
  resolveTheme,
  subscribeTheme,
} from '../themeManager.ts';

describe('theme/themeManager', () => {
  beforeEach(() => {
    resetThemeManager();
  });

  it('lists and resolves presets and composes single-slice overrides without mutation', () => {
    assert.equal(getActiveTheme().id, 'midnight-cinema');
    assert.deepEqual(listThemePresets().map((p) => p.id), ['midnight-cinema', 'solar-anime', 'golden-wind', 'obsidian-sky']);
    assert.equal(resolveTheme('solar-anime'), SOLAR_ANIME_THEME);
    assert.equal(resolveTheme('midnight-cinema'), MIDNIGHT_CINEMA_THEME);
    assert.equal(resolveTheme('golden-wind'), GOLDEN_WIND_THEME);
    assert.equal(resolveTheme('obsidian-sky'), OBSIDIAN_SKY_THEME);
    assert.equal(resolveTheme('unknown-preset-id'), MIDNIGHT_CINEMA_THEME);

    const custom = composeTheme(GOLDEN_WIND_THEME, {
      id: 'passione-custom',
      palette: { primary: '#ffea00' },
      brand: { appName: 'Passione TV', playCtaLabel: '▶ Watch Episode' },
      motion: { hoverLiftPx: '-10px' },
    });

    assert.equal(custom.id, 'passione-custom');
    assert.equal(custom.palette.primary, '#ffea00');
    assert.equal(custom.palette.accent, GOLDEN_WIND_THEME.palette.accent);
    assert.equal(custom.brand.appName, 'Passione TV');
    assert.equal(custom.motion.hoverLiftPx, '-10px');
    assert.equal(GOLDEN_WIND_THEME.palette.primary, '#ffd447');
    assert.ok(renderThemeStyleSheet(GOLDEN_WIND_THEME).includes(':root {'));
  });

  it('applies CSS variables, preserves light mode overrides, and notifies subscribers', () => {
    const props = new Map<string, string>();
    const attrs = new Map<string, string>();
    const styles = new Map<string, { id: string; textContent: string }>();
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
    };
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

    const seen: string[] = [];
    const unsub = subscribeTheme((t) => seen.push(t.id));

    const applied = applyTheme('solar-anime', { brand: { appName: 'AnimeStream' } }, fakeRoot);
    assert.equal(applied.id, 'solar-anime');
    assert.equal(applied.brand.appName, 'AnimeStream');
    assert.equal(props.get('--sbc-primary'), '#ff6b00');
    assert.equal(attrs.get('data-sbc-theme'), 'solar-anime');
    assert.equal(attrs.get('data-sbc-motif'), 'cinema-glow');
    assert.ok(styles.get('sbc-active-theme-sheet')?.textContent?.includes('--sbc-primary: #ff6b00;'));
    assert.deepEqual(seen, ['solar-anime']);

    unsub();
    applyTheme('golden-wind', undefined, fakeRoot);
    assert.deepEqual(seen, ['solar-anime']);
    assert.equal(getActiveTheme().id, 'golden-wind');

    const lightMode = applyTheme('light', 'custom-theme', { storage, targetRoot: fakeRoot });
    assert.equal(lightMode, 'light');
    applyTheme('solar-anime', undefined, fakeRoot);
    assert.equal(props.get('--sbc-primary'), '#ff6b00');
    assert.equal(props.get('--sbc-canvas'), '#f8fafc');
  });
});
