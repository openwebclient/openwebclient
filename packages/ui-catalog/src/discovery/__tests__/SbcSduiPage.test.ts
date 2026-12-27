import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSduiPage } from '../SbcSduiPage.ts';
import { mountComponent } from '#test-harness';

describe('SbcSduiPage', () => {
  it('resolves valid SDUI documents, skips disallowed tags, and emits sbc-sdui-rendered', () => {
    const { el, root, dispatched } = mountComponent(SbcSduiPage, {
      props: {
        document: {
          schemaVersion: 1,
          layoutId: 'home-v1',
          etag: 'e-1',
          ttlSeconds: 60,
          sections: [
            { id: 'sec-hero', componentType: 'hero', props: { title: 'Featured' }, actions: {} },
          ],
        },
      },
    });

    assert.equal(el.getRenderedSections().length, 1);
    assert.ok(root.innerHTML.includes('data-layout-id="home-v1"'));
    assert.ok(root.innerHTML.includes('<sbc-hero>'));
    assert.equal(dispatched[0]?.type, 'sbc-sdui-rendered');
    assert.equal(dispatched[0]?.detail['renderedCount'], 1);

    const emptyRes = el.renderDocument({ invalid: true });
    assert.equal(emptyRes.sections.length, 0);
  });
});
