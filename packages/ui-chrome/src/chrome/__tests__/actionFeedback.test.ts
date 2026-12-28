import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createActionFeedback,
  formatClockTime,
  formatSettledStatus,
  yieldToNextPaint,
} from '../actionFeedback.ts';

describe('ui-kit/chrome actionFeedback (#155)', () => {
  it('guards duplicate concurrent actions and records settled & failed timestamps', async () => {
    let t = 1_700_000_000_000;
    const attrs = new Map<string, string>();
    const statusEl = {
      textContent: '',
      setAttribute: (k: string, v: string) => attrs.set(k, v),
    };

    const feedback = createActionFeedback({ now: () => (t += 25), statusEl });
    assert.equal(feedback.begin('play', 'Starting playback...'), true);
    assert.equal(feedback.begin('play', 'Duplicate'), false);
    assert.equal(feedback.isBusy('play'), true);
    assert.equal(attrs.get('aria-busy'), 'true');
    assert.equal(attrs.get('data-state'), 'pending');

    const settled = feedback.settle('play', 'Playback started');
    assert.ok(settled && settled.runCount === 1 && settled.elapsedMs === 25);
    assert.equal(feedback.isBusy('play'), false);
    assert.equal(attrs.get('aria-busy'), 'false');
    assert.equal(attrs.get('data-state'), 'settled');
    assert.equal(feedback.settle('missing', 'noop'), null);

    feedback.begin('sync', 'Syncing...');
    const failed = feedback.fail('sync', 'Sync failed');
    assert.ok(failed && attrs.get('data-state') === 'error');
    feedback.announce('Idle note', 'settled');
    assert.equal(feedback.getSnapshot().statusText, 'Idle note');
    assert.ok(formatSettledStatus('Done', t, 2, 12).includes('run #2'));
    assert.equal(formatClockTime(0).length, 8);
    await yieldToNextPaint();
  });
});
