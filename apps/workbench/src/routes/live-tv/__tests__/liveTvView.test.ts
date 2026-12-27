import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcLiveTvGuide } from '#src/index.js';
import { mountComponent } from '#test-harness';
import { renderLiveTvView } from '../liveTvView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/liveTvView', () => {
  it('seeds Live TV channels once per mounted <sbc-live-tv-guide> instance', () => {
    const { el: liveTvGuideEl, root } = mountComponent(SbcLiveTvGuide);
    const ctx = createViewTestContext({ route: '/live-tv', els: { liveTvGuideEl } });

    renderLiveTvView(ctx);
    assert.ok(root.innerHTML.includes('LIVE'));
    const snapshot = root.innerHTML;

    // Subsequent render should not overwrite or re-render the seeded guide unnecessarily
    renderLiveTvView(ctx);
    assert.equal(root.innerHTML, snapshot);
    liveTvGuideEl.disconnectedCallback();
  });
});
