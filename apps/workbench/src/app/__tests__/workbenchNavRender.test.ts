import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSideNav } from '@openwebclient/ui-kit';
import { mountComponent } from '#test-harness';
import { WORKBENCH_NAV_ITEMS } from '#workbench-routes';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { syncWorkbenchSideNav } from '../workbenchNavRender.ts';

describe('workbench/panels/workbenchNavRender', () => {
  it('syncs side-nav active path for player, live-tv, details, library, and utility state', () => {
    const prevDoc = globalThis.document;
    Reflect.set(globalThis, 'document', {
      documentElement: { getAttribute: () => 'dark' },
    });
    try {
      const { el: navEl, root: navRoot } = mountComponent(SbcSideNav);
      navEl.items = [...WORKBENCH_NAV_ITEMS];
      const firstItem = SAMPLE_ITEMS[0];
      assert.ok(firstItem);

      syncWorkbenchSideNav(navEl, '/player/live-1', { ...firstItem, isLive: true }, null, true, 'Brad');
      assert.equal(navRoot.querySelector('button[data-path="/live-tv"]')?.getAttribute('aria-current'), 'page');
      assert.ok(navRoot.innerHTML.includes('Brad'));

      syncWorkbenchSideNav(navEl, `/player/${firstItem.id}`, firstItem, null, false, 'Brad');
      assert.equal(navRoot.querySelector('button[data-path="/player"]')?.getAttribute('aria-current'), 'page');

      syncWorkbenchSideNav(navEl, '/player', { ...firstItem, isLive: true }, null, false, 'Brad');
      assert.equal(navRoot.querySelector('button[data-path="/live-tv"]')?.getAttribute('aria-current'), 'page');

      syncWorkbenchSideNav(navEl, '/player', { ...firstItem, isLive: false }, null, false, 'Brad');
      assert.equal(navRoot.querySelector('button[data-path="/player"]')?.getAttribute('aria-current'), 'page');

      syncWorkbenchSideNav(navEl, `/details/${firstItem.id}`, firstItem, null, false, 'Brad');
      assert.equal(navRoot.querySelector('button[data-path="/browse"]')?.getAttribute('aria-current'), 'page');

      syncWorkbenchSideNav(navEl, '/library/anime', firstItem, null, false, 'Brad');
      assert.equal(navRoot.querySelector('button[data-path="/browse"]')?.getAttribute('aria-current'), 'page');

      syncWorkbenchSideNav(navEl, '/open-media', firstItem, null, false, 'Brad');
      assert.equal(navRoot.querySelector('button[data-path="/open-media"]')?.getAttribute('aria-current'), 'page');
      navEl.disconnectedCallback();
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
