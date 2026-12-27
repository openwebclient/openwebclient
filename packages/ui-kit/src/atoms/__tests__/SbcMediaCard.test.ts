import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcMediaCard } from '../SbcMediaCard.ts';
import { mountComponent } from '#test-harness';

describe('SbcMediaCard', () => {
  it('renders media metadata and emits sbc-card-select with item id', () => {
    const card = mountComponent(SbcMediaCard, {
      props: { item: { id: 'ep-7', title: 'Episode 7', kind: 'EPISODE', rating: 'TV-14', progressPct: 60 } },
    });
    assert.ok(card.root.innerHTML.includes('Episode 7'));
    card.root.querySelector('button.card')?.click();
    assert.equal(card.dispatched[0]?.type, 'sbc-card-select');
    assert.equal(card.dispatched[0]?.detail['id'], 'ep-7');
  });
});
