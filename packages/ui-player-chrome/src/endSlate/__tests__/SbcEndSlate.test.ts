import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcEndSlate } from '../SbcEndSlate.ts';
import { mountComponent } from '#test-harness';

describe('SbcEndSlate', () => {
  it('renders up-next countdown, paginated recommendations, and emits sbc-endslate-action', () => {
    const { root, dispatched } = mountComponent(SbcEndSlate, {
      props: {
        endSlateData: {
          completedItem: { id: 'ep-1', title: 'Episode 1' },
          upNextItem: { id: 'ep-2', title: 'Episode 2' },
          countdownSec: 10,
          pageSize: 1,
          recommendations: [
            { id: 'rec-1', title: 'Similar 1' },
            { id: 'rec-2', title: 'Similar 2' },
          ],
        },
      },
    });

    assert.ok(root.innerHTML.includes('Up Next: Episode 2 (10s)'));
    root.querySelector('button[data-action="play-next"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-endslate-action');
    assert.equal(dispatched[0]?.detail['action'], 'play-next');

    root.querySelector('button[data-page="next"]')?.click();
    assert.ok(root.innerHTML.includes('Similar 2'));
    root.querySelector('button[data-rec-id="rec-2"]')?.click();
    assert.equal(dispatched[1]?.detail['action'], 'select-similar');
    assert.equal(dispatched[1]?.detail['id'], 'rec-2');
  });
});
