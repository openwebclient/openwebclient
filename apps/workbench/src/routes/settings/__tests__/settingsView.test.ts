import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MockElement, asDomDouble } from '#test-harness';
import { renderSettingsView } from '../settingsView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

class TestPanelEl extends MockElement {
  dataset: Record<string, string> = {};
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
  override querySelector(sel: string): MockElement | null {
    const tag = sel.toUpperCase();
    return this.children.find((c) => c.tagName === tag || (sel.startsWith('[') && c.attrs.has(sel.slice(1, -1).split('=')[0] ?? ''))) ?? super.querySelector(sel);
  }
}

describe('workbench/views/settingsView', () => {
  it('mounts <sbc-settings-router>, <sbc-subtitle-previewer>, theme toggle, and server switcher onto /settings', () => {
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestPanelEl(tag) });
    try {
      const panelMock = new TestPanelEl('section');
      panelMock.dataset['panel'] = 'settings';
      const panel = asDomDouble<HTMLElement>(panelMock);
      let renderedHost: HTMLElement | null = null;
      const ctx = createViewTestContext({
        view: 'settings',
        route: '/settings',
        viewHost: panel,
        renderServerSwitcher: (host) => {
          renderedHost = host;
        },
      });

      renderSettingsView(ctx);
      const routerEl = asDomDouble<{ deviceInfo?: Record<string, unknown> }>(panel.querySelector('sbc-settings-router'));
      assert.equal(routerEl?.deviceInfo?.['targetId'], ctx.deviceContext.targetId);
      assert.equal(routerEl?.deviceInfo?.['clientClass'], ctx.deviceContext.clientClass);
      assert.equal(routerEl?.deviceInfo?.['packaged'], ctx.router.packaged);
      assert.ok(renderedHost);
      assert.ok(panel.querySelector('sbc-settings-router'));
      assert.ok(panel.querySelector('sbc-subtitle-previewer'));
      assert.ok(panel.querySelector('sbc-theme-toggle'));
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
