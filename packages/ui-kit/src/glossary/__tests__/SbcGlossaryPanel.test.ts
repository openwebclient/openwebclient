import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcGlossaryPanel } from '../SbcGlossaryPanel.ts';
import { mountComponent } from '#test-harness';

describe('SbcGlossaryPanel', () => {
  it('renders dictionary entries and reflects expanded toggle state', () => {
    const { el, root } = mountComponent(SbcGlossaryPanel, {
      attrs: { heading: 'Architecture Glossary', expanded: '' },
      props: {
        dictionary: {
          abac: { term: 'ABAC', category: 'Security', formalExpansion: 'Attribute-Based Access Control', definition: 'Policy locking keys.' },
        },
      },
    });

    assert.equal(el.expanded, true);
    assert.ok(root.innerHTML.includes('Architecture Glossary'));
    assert.ok(root.innerHTML.includes('Attribute-Based Access Control'));
    assert.ok(root.innerHTML.includes('Policy locking keys.'));
  });
});
