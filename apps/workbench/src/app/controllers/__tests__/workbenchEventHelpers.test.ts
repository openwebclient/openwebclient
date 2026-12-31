import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/app-kit/player';
import { asDomDouble } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import {
  bindEpisodeAndLiveEvents,
  normalizeStreamFormat,
  parsePlayerActionDetail,
  parseSampleItem,
  readClosestDataAttr,
} from '../workbenchEventHelpers.ts';

describe('workbench/events/workbenchEventHelpers', () => {
  it('validates sample items, parses player action payloads, and handles live TV tune events', async () => {
    assert.equal(parseSampleItem(null), null);
    assert.equal(parseSampleItem({ id: '1', streamUrl: 'https://a.mp4' }), null);
    const sample = SAMPLE_ITEMS[0];
    assert.ok(sample);
    assert.equal(parseSampleItem(sample)?.id, sample.id);
    assert.equal(normalizeStreamFormat('hls'), 'hls');
    assert.equal(normalizeStreamFormat('unknown'), 'dash');

    const detail = parsePlayerActionDetail(new CustomEvent('sbc-player-action', { detail: { command: PLAYER_COMMAND.SET_RATE, rate: 1.5 } }));
    assert.deepEqual(detail, { command: PLAYER_COMMAND.SET_RATE, rate: 1.5 });

    const target = asDomDouble<EventTarget>({
      closest: () => ({ dataset: { category: 'scifi' } }),
    });
    assert.equal(readClosestDataAttr(target, 'button[data-category]', 'category'), 'scifi');

    const listeners = new Map<string, (ev: Event) => unknown>();
    const prevDoc = globalThis.document;
    Reflect.set(globalThis, 'document', {
      addEventListener(type: string, fn: (ev: Event) => unknown) {
        listeners.set(type, fn);
      },
    });
    try {
      const played: string[] = [];
      bindEpisodeAndLiveEvents({
        getActiveItems: () => SAMPLE_ITEMS,
        playItem: async (item) => { played.push(item.id); },
      });
      await listeners.get('sbc-livetv-action')?.(
        new CustomEvent('sbc-livetv-action', {
          detail: { action: 'tune', channelId: 'ch-live', streamUrl: 'https://live.example.com/1.m3u8', name: 'News' },
        }),
      );
      assert.deepEqual(played, ['ch-live']);
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
