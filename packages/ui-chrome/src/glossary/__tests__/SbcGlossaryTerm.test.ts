import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SBC_UI_CONSTANTS } from '@openwebclient/ui-tokens';
import { SbcGlossaryTerm } from '../SbcGlossaryTerm.ts';
import { mountComponent } from '#test-harness';

describe('SbcGlossaryTerm', () => {
  it('resolves glossary definitions and toggles pinned tooltip open state', () => {
    const { el, root } = mountComponent(SbcGlossaryTerm, {
      attrs: { term: 'ABAC', label: 'ABAC' },
      props: {
        dictionary: {
          abac: { term: 'ABAC', definition: 'Attribute-based access control.' },
        },
      },
    });

    assert.equal(el.hoverOpenDelayMs, SBC_UI_CONSTANTS.HOVER_INTENT_OPEN_MS);
    assert.equal(el.hoverCloseDelayMs, SBC_UI_CONSTANTS.HOVER_INTENT_CLOSE_MS);

    assert.equal(el.resolveEntry()?.term, 'ABAC');
    assert.ok(root.innerHTML.includes('Attribute-based access control.'));

    el.open = true;
    assert.equal(el.open, true);
    assert.equal(root.querySelector('[data-glossary-trigger]')?.getAttribute('aria-expanded'), 'true');
  });
});
