import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_ROUTE_LABELS,
  ROUTE_LABEL_KEY,
  isRouteLabelKey,
  resolveRouteLabel,
} from '../routeLabels.ts';
import { ALL_ROUTE_SLICES } from '../../slices.ts';

describe('routeLabels', () => {
  it('freezes DEFAULT_ROUTE_LABELS and covers all 39 canonical route slices', () => {
    assert.equal(Object.isFrozen(DEFAULT_ROUTE_LABELS), true);
    assert.equal(Object.keys(DEFAULT_ROUTE_LABELS).length, 39);
    for (const slice of ALL_ROUTE_SLICES) {
      assert.equal(isRouteLabelKey(slice.id), true);
      assert.equal(slice.label, DEFAULT_ROUTE_LABELS[slice.id]);
    }
  });

  it('rejects unknown route label keys', () => {
    assert.equal(isRouteLabelKey('nonexistent-route'), false);
    assert.equal(isRouteLabelKey(42), false);
    assert.equal(isRouteLabelKey(null), false);
  });

  it('resolves labels via optional translator with default fallback', () => {
    assert.equal(resolveRouteLabel(ROUTE_LABEL_KEY.HOME), 'Home');
    assert.equal(
      resolveRouteLabel(ROUTE_LABEL_KEY.HOME, (key) => (key === 'home' ? 'Inicio' : undefined)),
      'Inicio',
    );
    assert.equal(
      resolveRouteLabel(ROUTE_LABEL_KEY.BROWSE, () => undefined),
      'Browse',
    );
  });
});
