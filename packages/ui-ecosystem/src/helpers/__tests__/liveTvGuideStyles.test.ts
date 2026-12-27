import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LIVE_TV_GUIDE_STYLES } from '@openwebclient/ui-ecosystem/helpers/liveTvGuideStyles';

describe('liveTvGuideStyles', () => {
  it('exports non-empty CSS rules for the live TV guide component', () => {
    assert.equal(typeof LIVE_TV_GUIDE_STYLES, 'string');
    assert.ok(LIVE_TV_GUIDE_STYLES.includes('.iptv-bar'));
    assert.ok(LIVE_TV_GUIDE_STYLES.includes('.live-pill'));
  });
});
