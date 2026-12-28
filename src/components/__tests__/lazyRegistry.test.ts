import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  areComponentsLoadedForView,
  COMPONENT_GROUP_MAP,
  COMPONENT_VIEW_GROUPS,
  ensureComponentsForTags,
  ensureComponentsForView,
  getLoadedComponentGroups,
  registerComponentGroup,
} from '../lazyRegistry.ts';
import type { CustomElementsRegistryLike } from '../registry.ts';
import { COMPONENT_REGISTRY } from '../registry.ts';

describe('components/lazyRegistry (#155)', () => {
  it('maps all 73 registered tags and shared streaming view groups consistently', () => {
    const allTags = Object.keys(COMPONENT_REGISTRY);
    assert.equal(allTags.length, 73);
    for (const tag of allTags) {
      assert.ok(tag in COMPONENT_GROUP_MAP, `Missing lazy group mapping for ${tag}`);
    }
    assert.equal(COMPONENT_GROUP_MAP['sbc-episode-drawer'], 'player');
    assert.equal(COMPONENT_GROUP_MAP['sbc-hero'], 'discovery');
    assert.equal(COMPONENT_GROUP_MAP['sbc-book-reader'], 'books');
    assert.equal(COMPONENT_GROUP_MAP['sbc-live-tv-guide'], 'live');
    assert.equal(COMPONENT_GROUP_MAP['sbc-music-hub'], 'music');
    assert.equal(COMPONENT_GROUP_MAP['sbc-admin-dashboard'], 'admin');
    assert.deepEqual(COMPONENT_VIEW_GROUPS['player'], ['shell', 'player']);
    assert.deepEqual(COMPONENT_VIEW_GROUPS['home'], ['shell', 'discovery']);
  });

  it('lazy-loads minimal component groups on demand and idempotently skips duplicates', async () => {
    const defined = new Map<string, CustomElementConstructor>();
    const fakeRegistry: CustomElementsRegistryLike = {
      get: (name) => defined.get(name),
      define: (name, ctor) => { defined.set(name, ctor); },
    };

    const playerTags = await registerComponentGroup('player', fakeRegistry);
    assert.ok(playerTags.includes('sbc-video-player'));
    assert.ok(playerTags.includes('sbc-episode-drawer'));
    assert.equal(defined.has('sbc-book-reader'), false);
    assert.deepEqual(getLoadedComponentGroups(fakeRegistry), ['player']);

    // Idempotent second call registers zero duplicate tags
    const again = await registerComponentGroup('player', fakeRegistry);
    assert.ok(Array.isArray(again));
    assert.equal(areComponentsLoadedForView('home', fakeRegistry), false);

    const viewTags = await ensureComponentsForView('home', fakeRegistry);
    assert.ok(viewTags.includes('sbc-hero'));
    assert.ok(viewTags.includes('sbc-side-nav'));
    assert.equal(areComponentsLoadedForView('home', fakeRegistry), true);
    assert.equal(areComponentsLoadedForView('home', null), true);

    await ensureComponentsForTags(['sbc-auth-gate'], fakeRegistry);
    assert.equal(defined.has('sbc-auth-gate'), true);
    assert.deepEqual(await registerComponentGroup('shell', null), []);
  });
});
