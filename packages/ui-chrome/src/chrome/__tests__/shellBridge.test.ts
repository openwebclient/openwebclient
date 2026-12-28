import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createNotificationAutoDismiss,
  handleShellNavUtilityAction,
  mountElement,
  resolveNotificationAutoDismissMs,
  resolveSideNavBinding,
  SHELL_LAYOUT_MODE_OPTIONS,
  syncShellDisplayLayout,
} from '../shellBridge.ts';

describe('ui-kit/chrome shellBridge (#155)', () => {
  it('maps navChrome values and syncs dogfood layout bounds on shell & nav', () => {
    assert.ok(SHELL_LAYOUT_MODE_OPTIONS.some((x) => x.id === 'tv-10ft'));
    assert.deepEqual(resolveSideNavBinding('collapsed-rail'), { layout: 'rail', collapsible: false });
    assert.deepEqual(resolveSideNavBinding('bottom-bar'), { layout: 'bottom-bar', collapsible: false });
    assert.deepEqual(resolveSideNavBinding('top-bar-drawer'), { layout: 'drawer', collapsible: true });
    assert.deepEqual(resolveSideNavBinding('top-bar'), { layout: 'top-bar', collapsible: false });

    const attrs = new Map<string, string>();
    const styles = new Map<string, string>();
    const shell = {
      style: {
        set maxWidth(v: string) { styles.set('max-width', v); },
        set marginInline(v: string) { styles.set('margin-inline', v); },
        removeProperty(k: string) { styles.delete(k); },
      },
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      removeAttribute: (k: string) => attrs.delete(k),
    };
    const nav = { layout: 'top-bar' as const, collapsible: false };

    syncShellDisplayLayout(shell, nav, {
      navChrome: 'top-bar-drawer', strictBinding: false, isOverridden: true, overrideSource: 'scale', containerWidth: 420,
    });
    assert.equal(nav.layout, 'drawer');
    assert.equal(nav.collapsible, true);
    assert.equal(attrs.get('data-dogfood-preview'), 'true');
    assert.equal(styles.get('max-width'), '420px');

    syncShellDisplayLayout(shell, nav, {
      navChrome: 'top-bar', strictBinding: true, isOverridden: false, overrideSource: 'none', containerWidth: 1280,
    });
    assert.equal(attrs.has('data-dogfood-preview'), false);
    assert.equal(styles.has('max-width'), false);
  });

  it('auto-dismisses notifications deterministically and dispatches utility & mountElement helpers', async () => {
    assert.equal(resolveNotificationAutoDismissMs(null), 5000);
    assert.equal(resolveNotificationAutoDismissMs(0), 0);

    const dismissed: string[] = [];
    const auto = createNotificationAutoDismiss({ ms: 10, dismiss: (id) => dismissed.push(id) });
    auto.sync([{ id: 'n1' }, { id: 'n2' }]);
    auto.sync([{ id: 'n2' }]);
    await new Promise((r) => setTimeout(r, 25));
    assert.deepEqual(dismissed, ['n2']);
    auto.destroy();

    let renders = 0;
    const inspector = { open: false };
    const dt = { open: true, isOpen() { return this.open; }, close() { this.open = false; }, toggle() { this.open = !this.open; } };
    assert.equal(handleShellNavUtilityAction('toggle-inspector', {
      toggleTheme: () => {}, layoutInspectorEl: inspector, devTools: dt, renderView: () => { renders += 1; },
    }), true);
    assert.equal(inspector.open, true);
    assert.equal(dt.open, false);
    assert.equal(renders, 1);
    assert.equal(handleShellNavUtilityAction('unknown', {
      toggleTheme: () => {}, devTools: dt, renderView: () => {},
    }), false);

    const children: unknown[] = [];
    const created = { tag: '', className: '' };
    const host = {
      ownerDocument: { createElement: (tag: string) => { created.tag = tag; return created; } },
      appendChild: (el: unknown) => { children.push(el); return el; },
    };
    const out = mountElement(host, 'div', { className: 'ok' });
    assert.equal(children.length, 1);
    assert.equal(out.className, 'ok');
  });
});
