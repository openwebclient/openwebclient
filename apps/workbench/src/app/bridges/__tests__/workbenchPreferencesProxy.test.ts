import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createReactiveStore } from '@openwebclient/core/store/index';
import { createWorkbenchPreferencesProxy } from '../workbenchPreferencesProxy.ts';

describe('workbenchPreferencesProxy', () => {
  it('lazily resolves preferences module for syncDeepLink, getSearchQuery, updateTheme, and dispose', async () => {
    const calls: string[] = [];
    const store = createReactiveStore({ eventBus: createEventBus() });
    const proxy = createWorkbenchPreferencesProxy(store, async () => ({
      initLazyWorkbenchPreferences: () => ({
        getSearchQuery: (path) => (path.includes('q=dune') ? 'dune' : ''),
        syncDeepLink: async (deps) => { calls.push(`sync:${deps.path}`); },
        updateTheme: (theme) => { calls.push(`theme:${theme}`); },
        dispose: () => { calls.push('dispose'); },
      }),
    }));

    assert.equal(proxy.getSearchQuery('/search?q=dune'), null);
    proxy.updateTheme('light');

    const q = await proxy.syncDeepLink({
      path: '/search?q=dune',
      activeItems: [],
      activePlayingItem: null,
      streamLoaded: false,
      playItem: async () => {},
    });

    assert.equal(q, 'dune');
    assert.equal(proxy.getSearchQuery('/search?q=dune'), 'dune');
    proxy.dispose();
    assert.deepEqual(calls, ['theme:light', 'sync:/search?q=dune', 'dispose']);
  });
});
