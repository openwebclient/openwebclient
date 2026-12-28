import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createLazyComponentRegistry,
  type CustomElementsRegistryLike,
} from '../lazyComponentRegistry.ts';

describe('ui-kit/lazyComponentRegistry', () => {
  it('loads domain groups on demand, deduplicates concurrent calls, and respects SSR null registries', async () => {
    let shellLoads = 0;
    const defined = new Map<string, CustomElementConstructor>();
    const registry: CustomElementsRegistryLike = {
      get: (name) => defined.get(name),
      define: (name, ctor) => { defined.set(name, ctor); },
    };

    const ctorBox: object = { ctor: class MockEl {} };
    const fakeCtor: CustomElementConstructor = Reflect.get(ctorBox, 'ctor');
    const lazy = createLazyComponentRegistry({
      loaders: {
        shell: async () => { shellLoads += 1; return [['sbc-button', fakeCtor]]; },
        player: async () => [['sbc-video-player', fakeCtor]],
      },
      viewGroups: { home: ['shell'], player: ['shell', 'player'] },
      tagGroupMap: { 'sbc-button': 'shell', 'sbc-video-player': 'player' },
      defaultViewGroups: ['shell'],
    });

    assert.equal(lazy.areComponentsLoadedForView('player', registry), false);
    assert.equal(lazy.areComponentsLoadedForView('player', null), true);

    const [a, b] = await Promise.all([
      lazy.registerComponentGroup('shell', registry),
      lazy.registerComponentGroup('shell', registry),
    ]);
    assert.deepEqual(a, ['sbc-button']);
    assert.deepEqual(b, ['sbc-button']);
    assert.equal(shellLoads, 1);

    await lazy.ensureComponentsForView('player', registry);
    assert.equal(lazy.areComponentsLoadedForView('player', registry), true);
    assert.deepEqual(lazy.getLoadedComponentGroups(registry), ['shell', 'player']);

    await lazy.ensureComponentsForTags(['sbc-video-player'], registry);
    assert.equal(defined.has('sbc-video-player'), true);
    assert.deepEqual(await lazy.registerComponentGroup('shell', null), []);
  });
});
