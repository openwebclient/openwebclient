import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyShakaQualityCeiling,
  readShakaQualityLevels,
} from '#playback-driver-shaka/qualityHelpers';

describe('qualityHelpers', () => {
  it('deduplicates and sorts advertised Shaka variant heights with peak bandwidth', () => {
    const player = {
      load: async () => undefined,
      getVariantTracks: () => [
        { height: 1080, bandwidth: 5_000_000 },
        { height: 720, bandwidth: 2_000_000 },
        { height: 720, bandwidth: 3_000_000 },
        { height: 0, bandwidth: 100 },
        { height: Number.NaN, bandwidth: 100 },
        { bandwidth: 100 },
      ],
    };
    assert.deepEqual(readShakaQualityLevels(player), [
      { height: 720, bandwidth: 3_000_000 },
      { height: 1080, bandwidth: 5_000_000 },
    ]);
    assert.deepEqual(readShakaQualityLevels({ load: async () => undefined }), []);
  });

  it('applies dynamic ABR maxHeight restrictions and clears Auto with Infinity', () => {
    const configured: Array<Record<string, unknown>> = [];
    const player = {
      load: async () => undefined,
      configure: (config: Record<string, unknown>) => { configured.push(config); },
    };

    assert.equal(applyShakaQualityCeiling(player, 720), true);
    assert.deepEqual(configured[0], { abr: { enabled: true, restrictions: { maxHeight: 720 } } });

    assert.equal(applyShakaQualityCeiling(player, null), true);
    assert.deepEqual(configured[1], { abr: { enabled: true, restrictions: { maxHeight: Number.POSITIVE_INFINITY } } });

    assert.equal(applyShakaQualityCeiling({ load: async () => undefined }, 720), false);
    assert.equal(applyShakaQualityCeiling({ load: async () => undefined, configure: () => false }, 720), false);
    assert.equal(
      applyShakaQualityCeiling({ load: async () => undefined, configure: () => { throw new Error('invalid config'); } }, 720),
      false,
    );
  });
});
