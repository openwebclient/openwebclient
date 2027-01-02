import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/app-kit/player';
import { asDomDouble } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import {
  WORKBENCH_DATA_ATTR,
  WORKBENCH_DATA_TARGET,
  WORKBENCH_DOM_EVENT,
  WORKBENCH_ELEMENT_ID,
} from '../workbenchEventConstants.ts';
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

  it('derives coupled data targets, container IDs, and window event names without click/keydown constant theater', () => {
    assert.deepEqual(WORKBENCH_ELEMENT_ID, {
      BROWSE_FILTERS: 'browse-filters',
      BROWSE_SCALE: 'browse-scale',
      COMIC_PICKER: 'comic-picker',
    });
    assert.deepEqual(WORKBENCH_DATA_ATTR, {
      CATEGORY: 'data-category',
      SCALE: 'data-scale',
      NAV_PATH: 'data-nav-path',
      COMIC: 'data-comic',
    });
    assert.deepEqual(WORKBENCH_DATA_TARGET.CATEGORY_BUTTON, {
      attr: 'data-category',
      selector: 'button[data-category]',
      datasetKey: 'category',
    });
    assert.deepEqual(WORKBENCH_DATA_TARGET.NAV_PATH, {
      attr: 'data-nav-path',
      selector: '[data-nav-path]',
      datasetKey: 'navPath',
    });
    assert.deepEqual(WORKBENCH_DATA_TARGET.COMIC_BUTTON, {
      attr: 'data-comic',
      selector: 'button[data-comic]',
      datasetKey: 'comic',
    });
    assert.equal('CLICK' in WORKBENCH_DOM_EVENT, false);
    assert.equal('KEYDOWN' in WORKBENCH_DOM_EVENT, false);
  });
});
