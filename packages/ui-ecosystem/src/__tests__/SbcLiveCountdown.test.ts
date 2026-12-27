import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeLiveEventStatus, SbcLiveCountdown } from '@openwebclient/ui-ecosystem/SbcLiveCountdown';
import { mountComponent } from '#test-harness';

describe('SbcLiveCountdown', () => {
  it('computes upcoming, live, and ended phases and emits countdown actions', () => {
    const ev = {
      id: 'evt-1',
      title: 'Championship Finals',
      startsAtIso: '2026-06-01T12:00:00.000Z',
      endsAtIso: '2026-06-01T14:00:00.000Z',
      description: 'Live arena feed',
    };
    assert.deepEqual(computeLiveEventStatus(ev, Date.parse('2026-06-01T11:59:00.000Z')), {
      phase: 'upcoming',
      remainingSec: 60,
    });
    assert.deepEqual(computeLiveEventStatus(ev, Date.parse('2026-06-01T12:30:00.000Z')), {
      phase: 'live',
      remainingSec: 0,
    });
    assert.deepEqual(computeLiveEventStatus(ev, Date.parse('2026-06-01T14:01:00.000Z')), {
      phase: 'ended',
      remainingSec: 0,
    });

    const { root, dispatched } = mountComponent(SbcLiveCountdown, {
      props: {
        currentTimeMs: Date.parse('2026-06-01T12:30:00.000Z'),
        eventInfo: ev,
      },
    });
    assert.ok(root.innerHTML.includes('BROADCAST LIVE NOW'));
    root.querySelector('button[data-action="tune"]')?.click();
    assert.ok(dispatched.some((e) => e.type === 'sbc-live-ready'));
    assert.ok(dispatched.some((e) => e.type === 'sbc-live-countdown-action' && e.detail['action'] === 'tune'));
  });
});
