import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcBeforeAfterCard } from '../SbcBeforeAfterCard.ts';
import { mountComponent } from '#test-harness';

describe('SbcBeforeAfterCard', () => {
  it('renders escaped failure and success contrast blocks', () => {
    const card = mountComponent(SbcBeforeAfterCard, {
      props: {
        contrast: {
          beforeTitle: 'Naive Filter',
          beforeCode: 'SELECT * FROM cases',
          beforeDetail: 'Leaks all hospitals on 1 bug.',
          afterTitle: 'IAM LeadingKeys',
          afterCode: 'PK = TENANT#hospital-north',
          afterDetail: 'AWS blocks cross-tenant queries at IAM layer.',
        },
      },
    });

    assert.ok(card.root.innerHTML.includes('Naive Filter'));
    assert.ok(card.root.innerHTML.includes('PK = TENANT#hospital-north'));
  });
});
