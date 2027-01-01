import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MockElement, asDomDouble } from '#test-harness';
import { renderSettingsView } from '../settingsView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

class TestPanelEl extends MockElement {
  dataset: Record<string, string> = {};
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
  override querySelector(sel: string): MockElement | null {
    for (const part of sel.split(',').map((s) => s.trim())) {
      const tag = part.toUpperCase();
      const found = this.children.find(
        (c) => c.tagName === tag || (part.startsWith('[') && c.attrs.has(part.slice(1, -1).split('=')[0] ?? '')),
      );
      if (found) return found;
    }
    return super.querySelector(sel);
  }
}

describe('workbench/views/settingsView', () => {
  it('mounts server switcher when activeBackend.flavor is jellyfin and removes stale host when switching to ott', () => {
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestPanelEl(tag) });
    try {
      const panelMock = new TestPanelEl('section');
      panelMock.dataset['panel'] = 'settings';
      const panel = asDomDouble<HTMLElement>(panelMock);
      let renderedHost: HTMLElement | null = null;
      let renderCalls = 0;

      const jellyfinCtx = createViewTestContext({
        view: 'settings',
        route: '/settings',
        viewHost: panel,
        activeBackend: {
          flavor: 'jellyfin',
          backendId: 'jellyfin',
          label: 'Jellyfin',
          items: [],
          profiles: [{ id: 'p-1', name: 'Alice', maturity: 'All Ages' }],
          capabilitiesSummary: 'Jellyfin',
        },
        renderServerSwitcher: (host) => {
          renderedHost = host;
          renderCalls += 1;
        },
      });

      renderSettingsView(jellyfinCtx);
      const routerEl = asDomDouble<{ deviceInfo?: Record<string, unknown>; backendSummary?: Record<string, unknown> }>(panel.querySelector(SBC_TAGS.SETTINGS_ROUTER));
      assert.equal(routerEl?.deviceInfo?.['targetId'], jellyfinCtx.deviceContext.targetId);
      assert.equal(routerEl?.deviceInfo?.['clientClass'], jellyfinCtx.deviceContext.clientClass);
      assert.equal(routerEl?.deviceInfo?.['packaged'], jellyfinCtx.router.packaged);
      assert.equal(routerEl?.backendSummary?.['diLayer'], 'Self-Hosted Media Server');
      assert.equal(routerEl?.backendSummary?.['sessionStatus'], 'Authenticated');
      assert.ok(renderedHost);
      assert.equal(renderCalls, 1);
      assert.ok(panel.querySelector(SBC_TAGS.SETTINGS_ROUTER));
      assert.ok(panel.querySelector(SBC_TAGS.SUBTITLE_PREVIEWER));
      assert.ok(panel.querySelector(SBC_TAGS.THEME_TOGGLE));

      let flowTriggered = 0;
      const ottCtx = createViewTestContext({
        view: 'settings',
        route: '/settings',
        viewHost: panel,
        activeBackend: {
          flavor: 'ott',
          backendId: 'streaming-ott',
          label: 'OTT',
          items: [],
          profiles: [],
          capabilitiesSummary: 'OTT',
        },
        renderServerSwitcher: () => {
          renderCalls += 1;
        },
        openBackendConnectionFlow: () => {
          flowTriggered += 1;
        },
      });

      renderSettingsView(ottCtx);
      assert.equal(renderCalls, 1, 'renderServerSwitcher must not be called when flavor is ott');
      assert.equal(routerEl?.backendSummary?.['diLayer'], 'HTTPS / OTT Catalog');
      assert.equal(routerEl?.backendSummary?.['sessionStatus'], 'Guest / Unauthenticated');
      const connectionCard = panel.querySelector(SBC_TAGS.SETTINGS_ROUTER)?.querySelector('[data-settings-connection-card]')
        ?? panel.querySelector('[data-settings-connection-card]');
      assert.ok(connectionCard, 'Unified connection workflow card must remain visible for OTT');
      assert.equal(connectionCard.hasAttribute('hidden'), false);
      panel.querySelector(SBC_TAGS.SETTINGS_ROUTER)?.dispatchEvent(asDomDouble<Event>({ type: 'sbc-open-connection-flow' }));
      assert.equal(flowTriggered, 1);
      const staleSlot = panel.querySelector(SBC_TAGS.SETTINGS_ROUTER)?.querySelector('[data-settings-server-slot]')
        ?? panel.querySelector('[data-settings-server-slot]');
      assert.ok(staleSlot);
      assert.equal(staleSlot.getAttribute('hidden'), '');
      assert.equal(staleSlot.innerHTML, '');
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
