import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSkipCuesPlugin } from '#src/plugins/createSkipCuesPlugin';

describe('createSkipCuesPlugin', () => {
  it('enforces fetchSkipCues config guard and preserves tri-state semantics (undefined -> [] -> null)', async () => {
    assert.throws(() => Reflect.apply(createSkipCuesPlugin, undefined, [{}]), TypeError);

    const disabledPlugin = createSkipCuesPlugin({
      fetchSkipCues: async () => [{ startSec: 10, endSec: 40 }],
    });
    assert.equal(disabledPlugin.getSkipCues(), undefined);
    assert.deepEqual(await disabledPlugin.loadSkipCues({ id: 'ep-1', durationSec: 300 }, false), []);

    const enabledPlugin = createSkipCuesPlugin({
      fetchSkipCues: async () => [{ label: 'Intro', startSec: 10, endSec: 60 }],
    });
    const cues = await enabledPlugin.loadSkipCues({ id: 'ep-1', durationSec: 300 }, true);
    assert.equal(cues?.length, 1);

    const failingPlugin = createSkipCuesPlugin({
      fetchSkipCues: async () => {
        throw new Error('503');
      },
    });
    assert.equal(await failingPlugin.loadSkipCues({ id: 'ep-2', durationSec: 300 }, true), null);
  });
});
