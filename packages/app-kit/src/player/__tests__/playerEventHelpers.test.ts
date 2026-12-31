import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { parsePlayerActionDetail } from '../playerEventHelpers.ts';

describe('app-kit/player/playerEventHelpers', () => {
  it('extracts typed command, track, and rate fields from CustomEvents', () => {
    assert.equal(parsePlayerActionDetail(new Event('click')), undefined);
    const ev = new CustomEvent('sbc-player-action', {
      detail: { command: PLAYER_COMMAND.SET_RATE, rate: 1.5, subtitleTrack: 'en', audioTrack: 'ja', extra: 123 },
    });
    assert.deepEqual(parsePlayerActionDetail(ev), {
      command: PLAYER_COMMAND.SET_RATE,
      subtitleTrack: 'en',
      audioTrack: 'ja',
      rate: 1.5,
    });
    const invalid = new CustomEvent('sbc-player-action', {
      detail: { command: 'unknown-cmd', rate: 1.25 },
    });
    assert.deepEqual(parsePlayerActionDetail(invalid), { rate: 1.25 });
  });
});
