import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SbcSettingsPanel } from '#src/index.js';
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
      const settingsEl = asDomDouble<SbcSettingsPanel>({ settings: {}, deviceInfo: null });
      const serverSwitcherEl = asDomDouble<HTMLElement>({});
      let renderedHost: HTMLElement | null = null;
      const ctx = createViewTestContext({
        route: '/settings',
        els: { settingsEl, serverSwitcherEl, panels: [panel] },
        renderServerSwitcher: (host) => {
          renderedHost = host;
        },
      });

      renderSettingsView(ctx);
      assert.equal(settingsEl.deviceInfo?.['targetId'], ctx.deviceContext.targetId);
      assert.equal(settingsEl.deviceInfo?.['clientClass'], ctx.deviceContext.clientClass);
      assert.equal(settingsEl.deviceInfo?.['packaged'], ctx.router.packaged);
      assert.equal(renderedHost, serverSwitcherEl);
      assert.ok(panel.querySelector('sbc-settings-router'));
      assert.ok(panel.querySelector('sbc-subtitle-previewer'));
      assert.ok(panel.querySelector('sbc-theme-toggle'));
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
