import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_STYLES } from '@openwebclient/ui-player/sync/styles';

describe('styles', () => {
  it('exports cinema-grade player CSS rules with HUD and reduced-motion styles', () => {
    assert.equal(typeof PLAYER_STYLES, 'string');
    assert.ok(PLAYER_STYLES.includes('.stage'));
    assert.ok(PLAYER_STYLES.includes('.loading-overlay'));
    assert.ok(PLAYER_STYLES.includes('prefers-reduced-motion'));
  });
});
