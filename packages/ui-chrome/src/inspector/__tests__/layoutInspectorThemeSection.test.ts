import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resetThemeManager } from '@openwebclient/ui-tokens/theme';
import {
  bindThemeInspectorEvents,
  handleThemeGridKeydown,
  renderThemeInspectorSection,
  selectInspectorTheme,
  THEME_SECTION_STYLES,
  toggleInspectorPolarity,
} from '../layoutInspectorThemeSection.ts';

describe('layoutInspectorThemeSection', () => {
  it('renders 12+ theme chips with swatches, variant badges, polarity toggle, and forced-colors CSS', () => {
    const html = renderThemeInspectorSection('midnight-cinema');
    assert.ok(html.includes('data-action="toggle-polarity"'));
    assert.ok(html.includes('data-theme-preset="warm-sepia"'));
    assert.ok(html.includes('data-theme-preset="high-contrast-light"'));
    assert.ok(html.includes('class="swatch"'));
    assert.ok(html.includes('cinema'));
    assert.ok(html.includes('editorial'));
    assert.ok(html.includes('broadcast'));
    assert.ok(html.includes('reading'));
    assert.ok(html.includes('high-contrast'));
    assert.ok(THEME_SECTION_STYLES.includes('@media (forced-colors:active)'));
  });

  it('switches themes and toggles paired dark/light polarity', async () => {
    resetThemeManager();
    const applied = await selectInspectorTheme('velvet-noir');
    assert.equal(applied, 'velvet-noir');

    const paired = await toggleInspectorPolarity('velvet-noir');
    assert.equal(paired, 'warm-sepia');

    const back = await toggleInspectorPolarity('warm-sepia');
    assert.equal(back, 'velvet-noir');
  });

  it('supports D-pad / arrow-key focus navigation across theme chips', () => {
    let focusedIndex = -1;
    const chips = [0, 1, 2].map((i) => ({ focus: () => { focusedIndex = i; } }));
    const mockRoot = {
      activeElement: chips[0],
      querySelectorAll: () => chips,
    };

    let prevented = false;
    handleThemeGridKeydown({ key: 'ArrowRight', preventDefault: () => { prevented = true; } }, mockRoot);
    assert.equal(prevented, true);
    assert.equal(focusedIndex, 1);

    handleThemeGridKeydown({ key: 'ArrowLeft', preventDefault: () => {} }, mockRoot);
    assert.equal(focusedIndex, 2);
  });

  it('binds click and keydown events on ShadowRoot via bindThemeInspectorEvents', async () => {
    const handlers = new Map<string, (ev: Event) => void>();
    const applied: string[] = [];
    const fakeBtn = {
      getAttribute: () => 'warm-sepia',
      addEventListener: (t: string, fn: (ev: Event) => void) => { handlers.set(`btn:${t}`, fn); },
    };
    const fakeRoot = {
      querySelector: (sel: string) => ({
        addEventListener: (t: string, fn: (ev: Event) => void) => { handlers.set(`${sel}:${t}`, fn); },
      }),
      querySelectorAll: () => [fakeBtn],
    };

    bindThemeInspectorEvents(fakeRoot, (id) => { applied.push(id); });
    handlers.get('btn:click')?.(new Event('click'));
    handlers.get('button[data-action="toggle-polarity"]:click')?.(new Event('click'));
    handlers.get('.theme-grid:keydown')?.(new Event('keydown'));
    await new Promise((r) => setTimeout(r, 20));
    assert.ok(applied.includes('warm-sepia'));
  });
});
