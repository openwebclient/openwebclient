import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bindContainerDisplayMatrix } from '#layout/containerLayoutObserver';
import { measureElementBoxLeaks, runContinuousSweepAudit } from '../layoutInspectorAudit.ts';

describe('layoutInspectorAudit', () => {
  it('detects out-of-bounds child controls and SVG text leaks', () => {
    const rootOk = {
      getBoundingClientRect: () => ({ left: 0, right: 400, top: 0, bottom: 300, width: 400, height: 300 }),
      querySelectorAll: () => [],
    };
    assert.equal(measureElementBoxLeaks(rootOk), 0);

    const overflowBtn = {
      getBoundingClientRect: () => ({ left: 0, right: 450, top: 0, bottom: 40, width: 450, height: 40 }),
    };
    const rootLeaky = {
      getBoundingClientRect: () => ({ left: 0, right: 400, top: 0, bottom: 300, width: 400, height: 300 }),
      querySelectorAll: (sel: string) => (sel.includes('button') ? [overflowBtn] : []),
    };
    assert.equal(measureElementBoxLeaks(rootLeaky), 1);
  });

  it('runs 0->1 continuous sweep audit and restores strictBinding state', () => {
    const target = {
      clientWidth: 1280,
      clientHeight: 720,
      setAttribute: () => {},
      getBoundingClientRect: () => ({ left: 0, right: 1280, top: 0, bottom: 720, width: 1280, height: 720 }),
      querySelectorAll: () => [],
    };
    const ctrl = bindContainerDisplayMatrix(target, { targetId: 'desktop-web' });
    const report = runContinuousSweepAudit(ctrl, target, 5);
    assert.equal(report.totalSteps, 5);
    assert.equal(report.passed, true);
    assert.equal(ctrl.getLayout().strictBinding, true);
    ctrl.disconnect();
  });
});
