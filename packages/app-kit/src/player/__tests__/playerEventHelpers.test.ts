import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parsePlayerActionDetail } from '../playerEventHelpers.ts';

describe('app-kit/player/playerEventHelpers', () => {
  it('extracts typed command, track, and rate fields from CustomEvents', () => {
    assert.equal(parsePlayerActionDetail(new Event('click')), undefined);
    const ev = new CustomEvent('sbc-player-action', {
      detail: { command: 'rate', rate: 1.5, subtitleTrack: 'en', audioTrack: 'ja', extra: 123 },
    });
    assert.deepEqual(parsePlayerActionDetail(ev), {
      command: 'rate',
      subtitleTrack: 'en',
      audioTrack: 'ja',
      rate: 1.5,
    });
  });
});
