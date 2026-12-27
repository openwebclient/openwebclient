import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCommunityPanel } from '@openwebclient/ui-ecosystem/SbcCommunityPanel';
import { mountComponent } from '#test-harness';

describe('SbcCommunityPanel', () => {
  it('posts comments with rating/spoiler metadata and reveals masked spoilers', () => {
    const { el, root, dispatched } = mountComponent(SbcCommunityPanel, {
      props: {
        itemId: 'ep-9',
        comments: [
          { id: 'c-1', author: 'Viewer', body: 'Hidden twist!', spoiler: true, rating: 5 },
        ],
      },
    });
    assert.equal(el.itemId, 'ep-9');
    assert.equal(el.comments.length, 1);

    const textarea = root.querySelector('#comment-body');
    assert.ok(textarea);
    textarea.value = 'Great episode';
    root.querySelector('#btn-post')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-community-action');
    assert.equal(dispatched[0]?.detail['action'], 'post');
    assert.equal(dispatched[0]?.detail['body'], 'Great episode');

    root.querySelector('button[data-reveal="c-1"]')?.click();
    assert.equal(dispatched[1]?.detail['action'], 'reveal-spoiler');
    assert.equal(dispatched[1]?.detail['commentId'], 'c-1');
  });
});
