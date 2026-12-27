import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createLogger } from '@openwebclient/core/logger';
import {
  normalizeCatalogItem,
  quarantineCorruptCatalogItems,
} from '#contract/dataSanitizer';
import { mockMediaItem } from '../__fixtures__/mediaItem.fixtures.ts';

describe('dataSanitizer', () => {
  it('should heal missing metadata, quarantine corrupt items, and emit loud error when all entries are corrupt', () => {
    const logs: Array<{ level: string; message: string }> = [];
    const logger = createLogger({
      scope: 'sanitizer',
      minLevel: 'debug',
      sinks: [(entry) => logs.push({ level: entry.level, message: entry.message })],
    });

    const valid = mockMediaItem({ id: 'ep-1', title: 'Healthy Episode' });
    const missingTitle = { id: 'ep-2', kind: 'EPISODE' };
    const missingId = { title: 'No ID' };

    const res = quarantineCorruptCatalogItems([valid, missingTitle, missingId, null], logger);
    assert.equal(res.items.length, 2);
    assert.equal(res.items[0]?.title, 'Healthy Episode');
    assert.equal(res.items[1]?.title, 'Untitled (ep-2)');
    assert.equal(res.healedCount, 1);
    assert.equal(res.quarantinedCount, 2);
    assert.equal(res.allCorrupt, false);

    const single = normalizeCatalogItem({ id: 'ok-9' }, logger);
    assert.equal(single.healed, true);
    assert.equal(single.item?.rating, 'NR');

    const allBad = quarantineCorruptCatalogItems([null, {}, { id: '   ' }], logger);
    assert.equal(allBad.allCorrupt, true);
    assert.ok(logs.some((e) => e.level === 'error' && e.message.includes('ALL CATALOG ITEMS CORRUPTED ERROR')));
  });
});
