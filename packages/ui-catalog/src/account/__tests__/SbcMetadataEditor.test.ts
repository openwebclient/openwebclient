import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcMetadataEditor } from '../SbcMetadataEditor.ts';
import { mountComponent } from '#test-harness';

describe('SbcMetadataEditor', () => {
  it('renders editable item fields and emits save, identify, and refresh-images actions', () => {
    const { root, dispatched } = mountComponent(SbcMetadataEditor, {
      props: { item: { id: 'm-1', title: 'Sintel', year: 2010, rating: 'PG' } },
    });

    assert.ok(root.innerHTML.includes('Sintel'));
    const titleInput = root.querySelector('input[name="title"]');
    if (titleInput) titleInput.value = 'Sintel Remastered';
    root.querySelector('form')?.dispatchEvent({ type: 'submit' });
    assert.equal(dispatched[0]?.type, 'sbc-metadata-action');
    assert.equal(dispatched[0]?.detail['action'], 'save');

    root.querySelector('button[data-action="identify"]')?.click();
    assert.equal(dispatched[1]?.detail['action'], 'identify');

    root.querySelector('button[data-action="refresh-images"]')?.click();
    assert.equal(dispatched[2]?.detail['action'], 'refresh-images');
  });
});
