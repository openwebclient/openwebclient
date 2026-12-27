import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE } from '@openwebclient/ui-player/constants';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { syncSkipControls } from '@openwebclient/ui-player/sync/skipStatusSync';
import { mountComponent } from '#test-harness';

describe('skipStatusSync', () => {
  it('renders skip/undo affordances, mode state, and polite live status from skip UI wiring', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const els = el._els;
    try {
      syncSkipControls(els, { ...DEFAULT_PLAYER_STATE });
      assert.equal(els.btnSkip.style['display'], 'none');
      assert.equal(els.btnUndoSkip?.style['display'], 'none');
      assert.equal(els.btnUndoSkip?.disabled, true);
      assert.equal(els.btnSkipMode?.textContent, 'Skip: Manual');
      assert.equal(els.btnSkipMode?.getAttribute('aria-pressed'), 'false');
      assert.equal(els.skipStatus?.textContent, '');

      syncSkipControls(
        els,
        { ...DEFAULT_PLAYER_STATE, activeSkipSegment: { label: 'Recap', startSec: 5, endSec: 15 } },
        { skipMode: 'auto', canUndo: true, statusText: 'Skipped Recap' },
      );
      assert.equal(els.btnSkip.style['display'], 'inline-block');
      assert.equal(els.btnSkip.textContent, 'Skip Recap');
      assert.equal(els.btnSkip.getAttribute('data-segment-type'), 'recap');
      assert.equal(els.btnUndoSkip?.style['display'], 'inline-block');
      assert.equal(els.btnUndoSkip?.disabled, false);
      assert.equal(els.btnUndoSkip?.getAttribute('aria-label'), 'Undo skip');
      assert.equal(els.btnSkipMode?.textContent, 'Skip: Auto');
      assert.equal(els.btnSkipMode?.getAttribute('aria-pressed'), 'true');
      assert.equal(els.skipStatus?.textContent, 'Skipped Recap');
      assert.equal(els.skipStatus?.getAttribute('role'), 'status');
      assert.equal(els.skipStatus?.getAttribute('aria-live'), 'polite');
    } finally {
      el.disconnectedCallback();
    }
  });

  it('tolerates partial HUD element shells without optional skip controls', () => {
    const btnSkip: { style: Record<string, string>; textContent: string; setAttribute: (name: string, value: string) => void; title: string } = {
      style: {}, textContent: '', setAttribute: () => {}, title: '',
    };
    syncSkipControls(
      { btnSkip } as never,
      { ...DEFAULT_PLAYER_STATE, activeSkipSegment: { label: 'Outro', startSec: 90, endSec: 120 } },
    );
    assert.equal(btnSkip.style['display'], 'inline-block');
    assert.equal(btnSkip.textContent, 'Skip Outro');
  });
});
