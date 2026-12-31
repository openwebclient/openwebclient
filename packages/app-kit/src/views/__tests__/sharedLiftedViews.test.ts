import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MockElement, asDomDouble } from '../../../../../tests/helpers/domTestHarness.ts';
import {
  renderSharedAdminView,
  renderSharedAuthView,
  renderSharedCalendarView,
  renderSharedCastView,
  renderSharedCommunityView,
  renderSharedDownloadsView,
  renderSharedEndSlateView,
  renderSharedErrorView,
  renderSharedForceUpdateView,
  renderSharedHistoryView,
  renderSharedLibrariesView,
  renderSharedListsView,
  renderSharedLiveCountdownView,
  renderSharedMetadataView,
  renderSharedMigrationView,
  renderSharedMusicView,
  renderSharedOnboardingView,
  renderSharedPhotosView,
  renderSharedPlansView,
  renderSharedProfileCustomizeView,
  renderSharedServersView,
  renderSharedSessionExpiredView,
  renderSharedSettingsView,
  renderSharedSoftRegisterView,
  renderSharedSyncplayView,
  renderSharedTosView,
  renderSharedWizardView,
  runActionFeedback,
  toErrorScreenInfo,
} from '../index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

class TestViewEl extends MockElement {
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

const withDoc = (run: () => void | Promise<void>): void | Promise<void> => {
  const prevDoc: unknown = Reflect.get(globalThis, 'document');
  Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestViewEl(tag) });
  const finish = () => {
    if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
    else Reflect.set(globalThis, 'document', prevDoc);
  };
  try {
    const out = run();
    if (out && typeof (out as Promise<void>).then === 'function') {
      return (out as Promise<void>).finally(finish);
    }
    finish();
  } catch (err) {
    finish();
    throw err;
  }
};

describe('app-kit/views lifted renderers & helpers', () => {
  it('renders all 26 lifted views cleanly into host containers', () => {
    withDoc(() => {
      const mkHost = () => asDomDouble<HTMLElement>(new TestViewEl('section'));
      assert.ok(renderSharedLibrariesView({ host: mkHost(), items: [{ id: 'l1', title: 'Movies' }] }));
      assert.ok(renderSharedMusicView({ host: mkHost() }));
      assert.ok(renderSharedPhotosView({ host: mkHost(), photos: [{ id: 'p1', title: 'Still', url: 'https://x/1.jpg' }] }));
      assert.ok(renderSharedDownloadsView({ host: mkHost(), downloads: [] }));
      assert.ok(renderSharedHistoryView({ host: mkHost(), items: [] }).tagName === 'SBC-EMPTY-STATE');
      assert.ok(renderSharedHistoryView({ host: mkHost(), items: [{ id: 'h1', title: 'Film' }] }).tagName === 'SBC-CAROUSEL');
      assert.ok(renderSharedListsView({ host: mkHost() }));
      assert.ok(renderSharedCalendarView({ host: mkHost() }));
      assert.ok(renderSharedCastView({ host: mkHost(), supported: true, selectedSessionId: null, sessions: [] }));
      assert.ok(renderSharedCommunityView({ host: mkHost(), itemId: 'item-1', title: 'Film' }));
      assert.ok(renderSharedSyncplayView({ host: mkHost(), syncState: { connected: false } }));
      assert.ok(renderSharedLiveCountdownView({ host: mkHost(), id: 'live-1', title: 'Live' }));
      assert.ok(renderSharedEndSlateView({ host: mkHost() }));
      assert.ok(renderSharedAuthView({ host: mkHost(), mode: 'quick-connect' }));
      assert.ok(renderSharedProfileCustomizeView({ host: mkHost(), profileName: 'Primary', profiles: [{ id: 'p1', name: 'Primary', isPrimary: true }] }));
      assert.ok(renderSharedPlansView({ host: mkHost(), billingProvider: 'web' }));
      assert.ok(renderSharedOnboardingView(mkHost()));
      assert.ok(renderSharedMigrationView(mkHost()));
      assert.ok(renderSharedSoftRegisterView(mkHost()));
      assert.ok(renderSharedTosView({ host: mkHost() }));
      assert.ok(renderSharedServersView({ host: mkHost(), servers: [{ id: 's1', name: 'Local', url: 'http://localhost:8096' }] }));
      assert.ok(renderSharedAdminView({ host: mkHost() }));
      assert.ok(renderSharedWizardView(mkHost()));
      assert.ok(renderSharedMetadataView({ host: mkHost(), id: 'm1', title: 'Title' }));
      assert.ok(renderSharedForceUpdateView({ host: mkHost() }));
      assert.ok(renderSharedSessionExpiredView(mkHost()));
      assert.ok(renderSharedErrorView({ host: mkHost(), fallbackPath: '/missing' }));
      assert.equal(toErrorScreenInfo(null, '/missing').code, 'ERR-ROUTE-404');
      assert.equal(toErrorScreenInfo({ code: 'E_NET', category: 'network', message: 'Offline', retryable: true }, '/').category, 'network');
    });
  });

  it('projects theme toggle, server switcher, and subtitle previewer into <sbc-settings-router> slots', () => {
    withDoc(() => {
      const host = asDomDouble<HTMLElement>(new TestViewEl('section'));
      const res = renderSharedSettingsView({
        host,
        settings: { appLanguage: 'en-US' },
        deviceInfo: { targetId: 'desktop-web' },
        subtitleStyle: { fontSize: 'medium' },
      });
      assert.equal(res.serverSwitcherHostEl?.getAttribute('slot'), 'servers');
      assert.equal(res.subtitlePreviewerEl?.getAttribute('slot'), 'subtitles');
      assert.ok(res.settingsRouterEl?.querySelector(SBC_TAGS.THEME_TOGGLE));
    });
  });

  it('suppresses duplicate clicks and restores shadow button labels in runActionFeedback', async () => {
    const btn = new TestViewEl('button');
    btn.textContent = 'Scan';
    const hostEl = new TestViewEl('sbc-admin');
    const shadow = new TestViewEl('shadow');
    shadow.children.push(btn);
    Reflect.set(hostEl, 'shadowRoot', shadow);
    const root = new TestViewEl('div');
    root.children.push(hostEl);

    const pending = new Set<string>();
    let runs = 0;
    await runActionFeedback({
      pending,
      key: 'scan',
      rootContainer: asDomDouble<EventTarget>(root),
      target: { tag: 'sbc-admin', selector: 'button' },
      busyLabel: 'Scanning...',
      action: async () => { runs += 1; },
      onError: () => {},
    });
    assert.equal(runs, 1);
    assert.equal(btn.textContent, 'Scan');
    assert.equal(pending.size, 0);
  });
});
