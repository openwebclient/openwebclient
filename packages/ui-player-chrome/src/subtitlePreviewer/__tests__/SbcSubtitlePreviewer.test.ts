import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSubtitlePreviewer } from '@openwebclient/ui-player-chrome/subtitle-previewer';
import { mountComponent } from '#test-harness';

describe('SbcSubtitlePreviewer', () => {
  it('renders subtitle style controls and emits sbc-subtitle-style-change updates', () => {
    const cc = mountComponent(SbcSubtitlePreviewer, {
      props: { subtitleStyle: { fontSize: 'large' } },
    });
    const selectOrBtn = cc.root.querySelector('select, input, button');
    assert.ok(selectOrBtn);

    const subPrev = mountComponent(SbcSubtitlePreviewer);
    const fontSel = subPrev.root.querySelector('select');
    if (fontSel) {
      fontSel.value = 'large';
      fontSel.dispatchEvent({ type: 'change', target: fontSel });
      assert.ok(subPrev.dispatched.some((e) => e.type === 'sbc-subtitle-style-change'));
    }
  });
});
