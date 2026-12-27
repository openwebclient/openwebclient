import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { INPUT_ACTIONS } from '#src/input/constants';
import {
  extractGamepadActions,
  findBestSpatialTarget,
  resolveAxisDirection,
  type FocusableEntry,
} from '#src/input/spatialAndGamepad';

describe('input/spatialAndGamepad', () => {
  it('applies configurable deadzone and dominant-axis resolution', () => {
    assert.equal(resolveAxisDirection([0.4, 0.3], 0.5), null);
    assert.equal(resolveAxisDirection([0.66, 0.95], 0.65), INPUT_ACTIONS.DOWN);
    assert.equal(resolveAxisDirection([-0.8, 0.7], 0.65), INPUT_ACTIONS.LEFT);
    assert.equal(extractGamepadActions({ buttons: [], axes: [0.4, 0] }, [], { deadzone: 0.5 }).length, 0);
    assert.equal(extractGamepadActions({ buttons: [], axes: [0.4, 0] }, [], { deadzone: 0.35 })[0]?.action, INPUT_ACTIONS.RIGHT);
  });

  it('picks nearest aligned spatial target while skipping disabled entries', () => {
    const registry = new Map<string, FocusableEntry>([
      ['a', { id: 'a', x: 0, y: 0, group: 'default' }],
      ['b', { id: 'b', x: 100, y: 0, group: 'default', disabled: true }],
      ['c', { id: 'c', x: 200, y: 0, group: 'default' }],
      ['d', { id: 'd', x: 120, y: 150, group: 'default' }],
    ]);
    const current = registry.get('a');
    assert.ok(current);
    assert.equal(findBestSpatialTarget(registry, current, INPUT_ACTIONS.RIGHT)?.id, 'c');
  });
});
