import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcLiveTvGuide } from '@openwebclient/ui-player-chrome';
import { mountComponent } from '#test-harness';
import { initWorkbenchLiveTv } from '../liveTvController.ts';

describe('workbench/features/live-tv/liveTvController', () => {
  it('seeds Live TV guide channels and programs', () => {
    const { el: guide, root: guideRoot } = mountComponent(SbcLiveTvGuide);
    initWorkbenchLiveTv(guide);
    assert.ok(guideRoot.innerHTML.includes('LIVE'));
    guide.disconnectedCallback();
  });
});
