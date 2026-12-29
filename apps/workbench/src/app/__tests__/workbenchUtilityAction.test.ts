import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { handleWorkbenchUtilityAction, readWorkbenchUtilityState } from '../workbenchUtilityAction.ts';

describe('workbenchUtilityAction', () => {
  it('toggles theme polarity, updates preferences, and re-renders', () => {
    const applied: Array<{ theme: string; key: string }> = [];
    const updated: string[] = [];
    let renders = 0;

    handleWorkbenchUtilityAction('toggle-theme', {
      layoutInspectorEl: null,
      devTools: { isOpen: () => false, close: () => {}, toggle: () => {} },
      updateTheme: (theme) => updated.push(theme),
      renderState: () => { renders += 1; },
      rootElement: { getAttribute: () => 'light' },
      applyTheme: (theme, key) => applied.push({ theme, key }),
    });

    assert.equal(applied[0]?.theme, 'dark');
    assert.deepEqual(updated, ['dark']);
    assert.equal(renders, 1);
  });

  it('toggles layout inspector and closes open devtools', () => {
    const inspector = { open: false };
    let devToolsClosed = false;
    let renders = 0;

    handleWorkbenchUtilityAction('toggle-inspector', {
      layoutInspectorEl: inspector,
      devTools: { isOpen: () => true, close: () => { devToolsClosed = true; }, toggle: () => {} },
      updateTheme: () => {},
      renderState: () => { renders += 1; },
    });

    assert.equal(devToolsClosed, true);
    assert.equal(inspector.open, true);
    assert.equal(renders, 1);
  });

  it('toggles devtools and closes open layout inspector', () => {
    const inspector = { open: true };
    let toggled = false;
    let renders = 0;

    handleWorkbenchUtilityAction('toggle-devtools', {
      layoutInspectorEl: inspector,
      devTools: { isOpen: () => false, close: () => {}, toggle: () => { toggled = true; } },
      updateTheme: () => {},
      renderState: () => { renders += 1; },
    });

    assert.equal(inspector.open, false);
    assert.equal(toggled, true);
    assert.equal(renders, 1);
  });

  it('reads current utility state with explicit theme attribute and profile fallback', () => {
    const state = readWorkbenchUtilityState({
      layoutInspectorEl: { open: true },
      devTools: { isOpen: () => false },
      rootElement: { getAttribute: () => 'dark' },
    });

    assert.deepEqual(state, {
      themeMode: 'dark',
      inspectorOpen: true,
      devToolsOpen: false,
      profileName: 'Household Profile',
    });
  });
});
