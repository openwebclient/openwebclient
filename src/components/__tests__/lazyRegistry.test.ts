import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALL_ROUTE_SLICES, assertRouteComponentGroupsCovered } from '@openwebclient/app-kit/routing';
import {
  areComponentsLoadedForView,
  COMPONENT_GROUP_MAP,
  COMPONENT_VIEW_GROUPS,
  ensureComponentsForTags,
  ensureComponentsForView,
  getLoadedComponentGroups,
  registerComponentGroup,
} from '../lazyRegistry.ts';
import { COMPONENT_GROUP_LOADERS } from '../lazyGroupLoaders.ts';
import type { ComponentGroupId } from '../lazyRegistryMaps.ts';
import type { CustomElementsRegistryLike } from '../registry.ts';
import { COMPONENT_REGISTRY } from '../registry.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

describe('components/lazyRegistry (#155)', () => {
  it('maps all 75 registered tags and shared streaming view groups consistently', () => {
    const allTags = Object.keys(COMPONENT_REGISTRY);
    assert.equal(allTags.length, 75);
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.ACCOUNT_MENU], 'account');
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.STEP_FLOW_MODAL], 'account');
    for (const tag of allTags) {
      assert.ok(tag in COMPONENT_GROUP_MAP, `Missing lazy group mapping for ${tag}`);
    }
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.EPISODE_DRAWER], 'player');
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.HERO], 'discovery');
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.BOOK_READER], 'books');
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.LIVE_TV_GUIDE], 'live');
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.MUSIC_HUB], 'music');
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.ADMIN_DASHBOARD], 'admin');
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
    assert.ok(playerTags.includes(SBC_TAGS.VIDEO_PLAYER));
    assert.ok(playerTags.includes(SBC_TAGS.EPISODE_DRAWER));
    assert.equal(defined.has(SBC_TAGS.BOOK_READER), false);
    assert.deepEqual(getLoadedComponentGroups(fakeRegistry), ['player']);

    // Idempotent second call registers zero duplicate tags
    const again = await registerComponentGroup('player', fakeRegistry);
    assert.ok(Array.isArray(again));
    assert.equal(areComponentsLoadedForView('home', fakeRegistry), false);

    const viewTags = await ensureComponentsForView('home', fakeRegistry);
    assert.ok(viewTags.includes(SBC_TAGS.HERO));
    assert.ok(viewTags.includes(SBC_TAGS.SIDE_NAV));
    assert.equal(areComponentsLoadedForView('home', fakeRegistry), true);
    assert.equal(areComponentsLoadedForView('home', null), true);

    await ensureComponentsForTags([SBC_TAGS.AUTH_GATE], fakeRegistry);
    assert.equal(defined.has(SBC_TAGS.AUTH_GATE), true);
    assert.deepEqual(await registerComponentGroup('shell', null), []);
  });

  it('maintains 100% parity between COMPONENT_GROUP_MAP and every tag registered in COMPONENT_GROUP_LOADERS', async () => {
    const loaderTagToGroup = new Map<string, ComponentGroupId>();
    for (const [groupId, loader] of Object.entries(COMPONENT_GROUP_LOADERS) as Array<[ComponentGroupId, () => Promise<readonly (readonly [string, CustomElementConstructor])[]>]>) {
      const entries = await loader();
      for (const [tag] of entries) {
        assert.equal(loaderTagToGroup.has(tag), false, `Duplicate tag ${tag} in COMPONENT_GROUP_LOADERS`);
        loaderTagToGroup.set(tag, groupId);
      }
    }

    assert.equal(loaderTagToGroup.size, Object.keys(COMPONENT_GROUP_MAP).length);
    for (const [tag, groupId] of Object.entries(COMPONENT_GROUP_MAP)) {
      assert.equal(loaderTagToGroup.get(tag), groupId, `Group mismatch for ${tag}`);
    }
    assert.equal(COMPONENT_GROUP_MAP[SBC_TAGS.ERROR_SCREEN], 'shell');
  });

  it('covers every RouteSlice.componentGroups in COMPONENT_GROUP_LOADERS and COMPONENT_VIEW_GROUPS', () => {
    assert.doesNotThrow(() => assertRouteComponentGroupsCovered(ALL_ROUTE_SLICES, COMPONENT_GROUP_LOADERS));
    for (const slice of ALL_ROUTE_SLICES) {
      assert.deepEqual(COMPONENT_VIEW_GROUPS[slice.id], slice.componentGroups, `View group mismatch for ${slice.id}`);
    }
  });
});
