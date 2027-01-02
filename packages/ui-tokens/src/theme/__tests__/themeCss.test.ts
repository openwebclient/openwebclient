import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GOLDEN_WIND_THEME } from '../goldenWindPreset.ts';
import { buildThemeStyleSheet, injectThemeStyleSheet, themeToCssVariables } from '../themeCss.ts';

describe('theme/themeCss', () => {
  it('emits Shadow-DOM-piercing CSS variables, keyframes, reduced-motion guards, and injects style sheet', () => {
    const vars = themeToCssVariables(GOLDEN_WIND_THEME);
    assert.equal(vars['--sbc-primary'], '#ffd447');
    assert.equal(vars['--sbc-primary-strong'], GOLDEN_WIND_THEME.palette.primaryHover);
    assert.equal(vars['--sbc-accent'], '#ff2a85');
    assert.equal(vars['--sbc-hover-lift'], '-7px');
    assert.equal(vars['--sbc-hover-scale'], '1.035');

    const css = buildThemeStyleSheet(GOLDEN_WIND_THEME);
    assert.ok(css.includes(':root {'));
    assert.ok(css.includes('--sbc-cta-gradient:'));
    assert.ok(css.includes('@keyframes sbc-fade-up'));
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));

    const styles = new Map<string, { id: string; textContent: string }>();
    const doc = {
      getElementById: (id: string) => styles.get(id) ?? null,
      createElement: () => ({ id: '', textContent: '' }),
      head: { appendChild: (el: { id: string; textContent: string }) => { styles.set(el.id, el); } },
    };
    injectThemeStyleSheet(doc, css);
    assert.ok(styles.get('sbc-active-theme-sheet')?.textContent.includes('--sbc-primary'));
  });
});
