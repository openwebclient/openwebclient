import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcReleaseCalendar } from '@openwebclient/ui-catalog';
import { mountComponent } from '#test-harness';

describe('SbcReleaseCalendar', () => {
  it('switches day tabs and emits open and remind actions', () => {
    const { el, root, dispatched } = mountComponent(SbcReleaseCalendar, {
      props: {
        timezone: 'America/New_York',
        entries: [
          { id: 'r-1', day: 'Mon', timeLabel: '18:00', title: 'Arc One', episodeLabel: 'E01' },
          { id: 'r-2', day: 'Fri', timeLabel: '20:00', title: 'Arc Two', episodeLabel: 'E05', isDub: true },
        ],
      },
    });

    assert.ok(root.innerHTML.includes('Arc One'));
    root.querySelector('button[data-select="r-1"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-calendar-action', detail: { action: 'open', itemId: 'r-1' } });

    root.querySelector('button[data-remind="r-1"]')?.click();
    assert.deepEqual(dispatched[1], { type: 'sbc-calendar-action', detail: { action: 'remind', itemId: 'r-1' } });

    root.querySelector('button[data-day="Fri"]')?.click();
    assert.equal(el.activeDay, 'Fri');
    assert.ok(root.innerHTML.includes('Arc Two'));
    assert.ok(root.innerHTML.includes('DUB'));
  });
});
