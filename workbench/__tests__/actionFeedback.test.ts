import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asDomDouble } from '#test-harness';
import {
  createWorkbenchActionFeedback,
  formatClockTime,
  formatSettledStatus,
  yieldToNextPaint,
} from '../actions/actionFeedback.ts';

function createStatusEl(): { el: HTMLElement; attrs: Map<string, string> } {
  const attrs = new Map<string, string>();
  const el = asDomDouble<HTMLElement>({
    textContent: '',
    setAttribute(key: string, value: string) { attrs.set(key, value); },
  });
  return { el, attrs };
}

describe('workbench/actionFeedback', () => {
  it('marks pending immediately, guards duplicate keys, and settles with timestamp, run count, and elapsed ms', () => {
    const { el, attrs } = createStatusEl();
    let nowMs = 1_000;
    const feedback = createWorkbenchActionFeedback({ now: () => nowMs, statusEl: el });

    assert.equal(feedback.begin('play', 'Loading Sintel…'), true);
    assert.equal(el.textContent, 'Loading Sintel…');
    assert.equal(attrs.get('aria-busy'), 'true');
    assert.equal(attrs.get('data-state'), 'pending');
    assert.equal(feedback.getSnapshot().busy, true);

    // Duplicate-fire guard while the same action key is in flight.
    assert.equal(feedback.begin('play', 'Loading Sintel…'), false);
    assert.equal(feedback.begin('download', 'Queueing…'), true);

    nowMs = 1_250;
    const settlement = feedback.settle('play', 'Now playing: Sintel');
    assert.ok(settlement);
    assert.equal(settlement.runCount, 1);
    assert.equal(settlement.elapsedMs, 250);
    assert.ok(settlement.text.startsWith('Now playing: Sintel · '));
    assert.ok(settlement.text.includes('run #1 · 250ms'));
    assert.equal(attrs.get('aria-busy'), 'true', 'other busy keys keep aria-busy true');

    nowMs = 1_400;
    feedback.fail('download', 'Download failed: Sintel');
    assert.equal(attrs.get('aria-busy'), 'false');
    assert.equal(attrs.get('data-state'), 'error');
    assert.ok(el.textContent.startsWith('Download failed: Sintel · '));
    assert.ok(el.textContent.includes('run #1 · 400ms'));
    assert.equal(feedback.settle('play', 'ignored after settle'), null);

    // Repeat runs use an incrementing run counter and stable settled state.
    assert.equal(feedback.begin('play', 'Loading Sintel…'), true);
    nowMs = 1_500;
    const second = feedback.settle('play', 'Now playing: Sintel');
    assert.equal(second?.runCount, 2);
    assert.equal(second?.elapsedMs, 100);
    assert.equal(attrs.get('data-state'), 'settled');
    assert.equal(attrs.get('aria-busy'), 'false');

    feedback.announce('Removed download: Sintel', 'settled');
    assert.equal(el.textContent, 'Removed download: Sintel');
    assert.equal(attrs.get('data-state'), 'settled');
    assert.equal(formatSettledStatus('Done', 0, 3, 42.6), `Done · ${formatClockTime(0)} · run #3 · 43ms`);
    assert.match(formatClockTime(0), /^\d{2}:\d{2}:\d{2}$/);
  });

  it('yields a paint boundary for pending UI', async () => {
    await yieldToNextPaint();
    assert.ok(true);
  });
});
