import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asDomDouble } from '#test-harness';
import type { SbcSourceLauncher } from '#src/index.js';
import { renderOpenMediaView } from '../openMediaView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/openMediaView', () => {
  it('injects deviceContext and eventBus onto <sbc-source-launcher>', () => {
    const sourceLauncherEl = asDomDouble<SbcSourceLauncher>({ deviceContext: null, eventBus: null });
    const ctx = createViewTestContext({ route: '/open-media', els: { sourceLauncherEl } });

    renderOpenMediaView(ctx);
    assert.equal(sourceLauncherEl.deviceContext, ctx.deviceContext);
    assert.equal(sourceLauncherEl.eventBus, ctx.eventBus);
  });
});
