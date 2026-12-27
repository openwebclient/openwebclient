import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPrefetchCoordinator } from '#src/prefetch/createPrefetchCoordinator';

describe('createPrefetchCoordinator', () => {
  it('prewarms manifest and init segment with preconnect deduplication and respects next-episode lead threshold', async () => {
    const eventBus = createEventBus();
    const warmed: string[] = [];
    eventBus.on('prefetch:warmed', (p) => {
      const url = p && typeof p === 'object' ? Reflect.get(p, 'url') : undefined;
      if (typeof url === 'string') warmed.push(url);
    });

    const appendedLinks: Array<{ rel: unknown; href: unknown }> = [];
    const coordinator = createPrefetchCoordinator({
      dwellMs: 0,
      eventBus,
      documentTarget: {
        head: {
          appendChild(node) {
            if (node && typeof node === 'object') {
              appendedLinks.push({ rel: Reflect.get(node, 'rel'), href: Reflect.get(node, 'href') });
            }
          },
        },
        createElement: () => ({ rel: '', href: '', crossOrigin: '' }),
      },
      fetchImpl: async (url) => ({
        ok: true,
        status: 200,
        headers: { get: () => 'application/dash+xml' },
        arrayBuffer: async () => new TextEncoder().encode(`data:${url}`).buffer,
      }),
    });

    const ok = await coordinator.prewarmNextEpisode({
      itemId: 'ep-2',
      manifestUrl: 'https://cdn.example/ep2/manifest.mpd',
      initSegmentUrl: 'https://cdn.example/ep2/init.mp4',
    });
    assert.equal(ok, true);
    assert.equal(appendedLinks.length, 1);
    assert.equal(warmed.length, 2);
    assert.ok(coordinator.consumeCached('https://cdn.example/ep2/manifest.mpd'));
    assert.equal(coordinator.shouldTriggerNextEpisode(275, 300, 30), true);
    assert.equal(coordinator.shouldTriggerNextEpisode(100, 300, 30), false);
    coordinator.destroy();
  });
});
