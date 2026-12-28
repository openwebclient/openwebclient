import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyMotionMode,
  resolveMotionMode,
  resolveRecommendedMotionMode,
  SBC_MOTION_CSS,
  SBC_MOTION_KEYFRAMES_CSS,
  SBC_MOTION_TOKENS,
  startBoundedViewTransition,
  type MotionTargetLike,
} from '@openwebclient/ui-tokens/motion';

function makeMotionTarget(): {
  target: MotionTargetLike;
  attrs: Map<string, string>;
  props: Map<string, string>;
} {
  const attrs = new Map<string, string>();
  const props = new Map<string, string>();
  const target: MotionTargetLike = {
    getAttribute: (k) => attrs.get(k) ?? null,
    setAttribute: (k, v) => { attrs.set(k, v); },
    removeAttribute: (k) => { attrs.delete(k); },
    style: {
      setProperty: (k, v) => { props.set(k, v); },
      removeProperty: (k) => { props.delete(k); },
    },
  };
  return { target, attrs, props };
}

describe('@openwebclient/ui-tokens/motion', () => {
  it('defines all 8 GPU-composited keyframes, stagger index variable, and data-motion CSS rules', () => {
    for (const kf of [
      'sbcFadeIn',
      'sbcSlideUp',
      'sbcScaleIn',
      'sbcModalEnter',
      'sbcDrawerSlide',
      'sbcToastEnter',
      'sbcFocusPulse',
      'sbcSkeletonWave',
    ]) {
      assert.ok(SBC_MOTION_KEYFRAMES_CSS.includes(`@keyframes ${kf}`), `Missing keyframe ${kf}`);
    }
    assert.equal(SBC_MOTION_TOKENS.staggerIndexVar, '--sbc-stagger-index');
    assert.ok(SBC_MOTION_CSS.includes('--sbc-stagger-index'));
    assert.ok(SBC_MOTION_CSS.includes('[data-motion="reduced"]'));
    assert.ok(SBC_MOTION_CSS.includes('[data-motion="off"]'));
    assert.ok(SBC_MOTION_CSS.includes('prefers-reduced-motion:reduce'));
  });

  it('resolves and applies data-motion="reduced|off|full" deterministically', () => {
    assert.equal(resolveRecommendedMotionMode({ override: 'off', lowTier: false }), 'off');
    assert.equal(resolveRecommendedMotionMode({ prefersReducedMotion: true }), 'reduced');
    assert.equal(resolveRecommendedMotionMode({ lowTier: true, disableOnLowTier: true }), 'off');
    assert.equal(resolveRecommendedMotionMode({ lowTier: true }), 'reduced');
    assert.equal(resolveRecommendedMotionMode(), 'full');

    const { target, attrs, props } = makeMotionTarget();
    applyMotionMode('reduced', target);
    assert.equal(attrs.get('data-motion'), 'reduced');
    assert.equal(resolveMotionMode(target), 'reduced');
    assert.equal(props.get('--sbc-duration-fast'), '1ms');

    applyMotionMode('off', target);
    assert.equal(attrs.get('data-motion'), 'off');
    assert.equal(props.get('--sbc-duration-base'), '0ms');

    applyMotionMode('full', target);
    assert.equal(attrs.has('data-motion'), false);
    assert.equal(resolveMotionMode(target), 'full');
  });

  it('runs startBoundedViewTransition progressively with reduced/off fallback and timeout guard', async () => {
    let calls = 0;
    const ranDirect = await startBoundedViewTransition(
      () => { calls += 1; },
      { document: null },
    );
    assert.equal(ranDirect, false);
    assert.equal(calls, 1);

    const { target } = makeMotionTarget();
    applyMotionMode('reduced', target);
    const skippedReduced = await startBoundedViewTransition(
      () => { calls += 1; },
      {
        document: {
          documentElement: target,
          startViewTransition: () => { throw new Error('should not be called'); },
        },
      },
    );
    assert.equal(skippedReduced, false);
    assert.equal(calls, 2);

    let skipped = false;
    const ranTransition = await startBoundedViewTransition(
      () => { calls += 1; },
      {
        motionMode: 'full',
        timeoutMs: 10,
        document: {
          startViewTransition: (cb) => {
            void cb();
            return {
              finished: new Promise(() => {}),
              skipTransition: () => { skipped = true; },
            };
          },
        },
      },
    );
    assert.equal(ranTransition, true);
    assert.equal(skipped, true);
    assert.equal(calls, 3);
  });
});
