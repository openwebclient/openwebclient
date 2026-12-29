import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createMockConformanceAdapter } from '../mockProvider.ts';
import {
  recordConformanceCheck,
  resolveConformanceSampleItemId,
  verifyConformancePlaybackInfo,
  type ConformanceCheckResult,
} from '../checks.ts';

describe('conformance checks helpers', () => {
  it('records passing and failing check outcomes', async () => {
    const checks: ConformanceCheckResult[] = [];
    await recordConformanceCheck(checks, 'ok-step', () => 'done');
    await recordConformanceCheck(checks, 'fail-step', () => {
      throw new Error('boom');
    });
    assert.equal(checks.length, 2);
    assert.equal(checks[0]?.passed, true);
    assert.equal(checks[1]?.passed, false);
    assert.equal(checks[1]?.detail, 'boom');
  });

  it('resolves sample item ids and verifies playback info', async () => {
    assert.equal(resolveConformanceSampleItemId({ hero: { id: 'hero-1' } }), 'hero-1');
    assert.equal(resolveConformanceSampleItemId({ rails: [{ items: [{ id: 'rail-9' }] }] }), 'rail-9');
    assert.equal(resolveConformanceSampleItemId({}, 'explicit-1'), 'explicit-1');

    const adapter = createMockConformanceAdapter();
    const resolvePlaybackInfo = Reflect.get(adapter.playback, 'resolvePlaybackInfo');
    assert.equal(typeof resolvePlaybackInfo, 'function');
    const info = await Reflect.apply(resolvePlaybackInfo as (...args: unknown[]) => Promise<unknown>, adapter.playback, ['feature-001']);
    assert.match(verifyConformancePlaybackInfo(adapter, info, 'feature-001'), /Normalized playback descriptor/);
  });
});
