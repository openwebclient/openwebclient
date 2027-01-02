import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MockElement, asDomDouble } from '#test-harness';
import { SERVER_PROVIDER_FLAVORS } from '@openwebclient/backend-contract';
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
  it('renders unified connection CTA without invoking renderServerSwitcher for jellyfin or ott', () => {
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestPanelEl(tag) });
    try {
      const panelMock = new TestPanelEl('section');
      panelMock.dataset['panel'] = 'settings';
      const panel = asDomDouble<HTMLElement>(panelMock);
      let renderCalls = 0;

      const jellyfinCtx = createViewTestContext({
        view: 'settings',
        route: '/settings',
        viewHost: panel,
        activeBackend: {
          flavor: SERVER_PROVIDER_FLAVORS.JELLYFIN,
          backendId: SERVER_PROVIDER_FLAVORS.JELLYFIN,
          label: 'Jellyfin',
          items: [],
          profiles: [{ id: 'p-1', name: 'Alice', maturity: 'All Ages' }],
          capabilitiesSummary: 'Jellyfin',
        },
        renderServerSwitcher: () => {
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
      assert.equal(renderCalls, 0, 'renderServerSwitcher must not be called for jellyfin');
      assert.equal(panel.querySelector('[data-settings-connection-card]'), null);
      assert.equal(panel.querySelector('[data-settings-connect-cta]'), null);
      const jellyfinSlot = panel.querySelector(SBC_TAGS.SETTINGS_ROUTER)?.querySelector('[data-settings-server-slot]')
        ?? panel.querySelector('[data-settings-server-slot]');
      assert.ok(jellyfinSlot);
      assert.equal(jellyfinSlot.getAttribute('hidden'), '');
      assert.equal(jellyfinSlot.innerHTML, '');
      assert.ok(panel.querySelector(SBC_TAGS.SETTINGS_ROUTER));
      assert.ok(panel.querySelector(SBC_TAGS.SUBTITLE_PREVIEWER));
      assert.ok(panel.querySelector(SBC_TAGS.THEME_TOGGLE));

      let flowTriggered = 0;
      const ottCtx = createViewTestContext({
        view: 'settings',
        route: '/settings',
        viewHost: panel,
        activeBackend: {
          flavor: SERVER_PROVIDER_FLAVORS.OTT,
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
      assert.equal(renderCalls, 0, 'renderServerSwitcher must not be called when flavor is ott');
      assert.equal(routerEl?.backendSummary?.['diLayer'], 'HTTPS / OTT Catalog');
      assert.equal(routerEl?.backendSummary?.['sessionStatus'], 'Guest / Unauthenticated');
      assert.equal(panel.querySelector('[data-settings-connection-card]'), null);
      assert.equal(panel.querySelector('[data-settings-connect-cta]'), null);
      panel.querySelector(SBC_TAGS.SETTINGS_ROUTER)?.dispatchEvent(asDomDouble<Event>({ type: 'sbc-open-connection-flow' }));
      assert.equal(flowTriggered, 1);
      const staleSlot = panel.querySelector(SBC_TAGS.SETTINGS_ROUTER)?.querySelector('[data-settings-server-slot]')
        ?? panel.querySelector('[data-settings-server-slot]');
      assert.ok(staleSlot);
      assert.equal(staleSlot.getAttribute('hidden'), '');
      assert.equal(staleSlot.innerHTML, '');

      let autoOpened = 0;
      const reauthCtx = createViewTestContext({
        view: 'settings',
        route: '/settings?tab=servers&reauth=1&next=%2Fdetails%2F123',
        viewHost: panel,
        openBackendConnectionFlow: () => { autoOpened += 1; },
      });
      renderSettingsView(reauthCtx);
      renderSettingsView(reauthCtx);
      assert.equal(asDomDouble<{ activeTab?: string }>(panel.querySelector(SBC_TAGS.SETTINGS_ROUTER))?.activeTab, 'servers');
      assert.equal(autoOpened, 1);
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
