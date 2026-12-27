import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_ICON_MASKS } from '@openwebclient/ui-player/sync/playerIcons';

describe('playerIcons', () => {
  it('exports encoded SVG data-URI mask icons for player transport and utility controls', () => {
    assert.ok(PLAYER_ICON_MASKS.play.startsWith('url("data:image/svg+xml,'));
    assert.ok(PLAYER_ICON_MASKS.pause.startsWith('url("data:image/svg+xml,'));
    assert.ok(PLAYER_ICON_MASKS.fsEnter.startsWith('url("data:image/svg+xml,'));
    assert.ok(PLAYER_ICON_MASKS.stats.startsWith('url("data:image/svg+xml,'));
  });
});
