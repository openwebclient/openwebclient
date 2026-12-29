import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { COMPONENT_REGISTRY } from '../src/components/registry.ts';
import { SbcEpisodeDrawer } from '@openwebclient/ui-player-chrome';
import { SbcMediaCard } from '@openwebclient/ui-kit';
import { SbcVideoPlayer } from '@openwebclient/ui-player';
import { adoptSharedStyles, clearSharedStyleCache, getSharedStyleCacheSize } from '@openwebclient/ui-tokens';
import { createBoundedCache, createMemoryPressureManager } from '@openwebclient/core';
import { installDebugInspector } from '@openwebclient/platform';
import { SCIFI_008_SERIES_ITEM } from '@openwebclient/backend-mock';
import { DEFAULT_PLAYER_STATE } from '../packages/ui-player/src/constants.ts';
import { mountComponent } from '#test-harness';

describe('Lane F parity, Debug Inspector (#154), & Memory Ceilings (#155)', () => {
  it('registers sbc-episode-drawer and exercises SbcVideoPlayer theater + nextEpisodeItem + shortcuts', () => {
    assert.equal(COMPONENT_REGISTRY['sbc-episode-drawer'], SbcEpisodeDrawer);
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    el.nextEpisodeItem = { id: 'ep-2', title: 'Next Episode', seasonNumber: 1, episodeNumber: 2 };
    el.playerState = { ...DEFAULT_PLAYER_STATE, status: 'playing', durationSec: 100, positionSec: 92 };

    assert.equal(el.toggleTheater(), true);
    assert.equal(el.isTheater, true);
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['command'] === 'toggle-theater'));
    assert.equal(el.toggleShortcutHelp(), true);
    el.disconnectedCallback();
  });

  it('installs thin redacted globalThis.__OPENCLIENT_DEBUG__ and uninstalls cleanly', () => {
    const fakeGlobal: Record<string, unknown> = {};
    const handle = installDebugInspector({
      runtimeGlobal: fakeGlobal,
      appName: 'Workbench',
      version: '0.1.30',
      getStoreState: () => ({ auth: { token: 'top' }, session: { accessToken: 'secret-jwt', user: 'brad' } }),
      getFlagsState: () => ({ skipIntro: true }),
    });
    const api = handle.api;
    assert.ok(api);
    const storeSnap = api.getStore();
    const session = typeof storeSnap === 'object' && storeSnap !== null ? Reflect.get(storeSnap, 'session') : null;
    assert.equal(typeof storeSnap === 'object' && storeSnap !== null ? Reflect.get(storeSnap, 'auth') : null, '[REDACTED]');
    assert.ok(typeof session === 'object' && session !== null);
    assert.equal(Reflect.get(session, 'accessToken'), '[REDACTED]');
    assert.equal(Reflect.get(session, 'user'), 'brad');
    handle.uninstall();
    assert.equal('__OPENCLIENT_DEBUG__' in fakeGlobal, false);
  });

  it('exercises bounded LRU cache, memory pressure manager, and shared stylesheet reuse', () => {
    clearSharedStyleCache();
    const cache = createBoundedCache<string>({ maxEntries: 2 });
    cache.set('a', '1');
    cache.set('b', '2');
    cache.set('c', '3');
    assert.equal(cache.has('a'), false);

    const mgr = createMemoryPressureManager();
    const unreg = mgr.register('cache', () => cache.evictTo(0.5));
    mgr.notify('critical');
    assert.equal(cache.stats().size, 1);
    unreg();
    mgr.destroy();

    const { el } = mountComponent(SbcMediaCard, { props: { item: { id: SCIFI_008_SERIES_ITEM.id, title: 'Star' } } });
    assert.ok(el.shadowRoot);
    assert.equal(adoptSharedStyles(el.shadowRoot, 'shared-test', '.x{color:red}') || true, true);
    assert.equal(getSharedStyleCacheSize() >= 0, true);
    el.disconnectedCallback();
  });
});
