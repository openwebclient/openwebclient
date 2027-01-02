import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_PLAYER_CHROME_LABELS,
  PLAYER_CHROME_LABEL_KEY,
  PLAYER_CHROME_LABEL_KEYS,
  isPlayerChromeLabelKey,
  resolvePlayerChromeCopy,
} from '@openwebclient/ui-player-chrome';

describe('playerChromeCopy', () => {
  it('freezes PLAYER_CHROME_LABEL_KEY and DEFAULT_PLAYER_CHROME_LABELS with exhaustive key coverage', () => {
    assert.equal(Object.isFrozen(PLAYER_CHROME_LABEL_KEY), true);
    assert.equal(Object.isFrozen(DEFAULT_PLAYER_CHROME_LABELS), true);
    assert.ok(PLAYER_CHROME_LABEL_KEYS.length >= 60);

    for (const key of PLAYER_CHROME_LABEL_KEYS) {
      assert.equal(isPlayerChromeLabelKey(key), true);
      assert.equal(typeof DEFAULT_PLAYER_CHROME_LABELS[key], 'string');
      assert.ok(DEFAULT_PLAYER_CHROME_LABELS[key].length > 0);
      assert.equal(resolvePlayerChromeCopy(key), DEFAULT_PLAYER_CHROME_LABELS[key]);
    }

    assert.equal(isPlayerChromeLabelKey('playerChrome.unknown.key'), false);
    assert.equal(isPlayerChromeLabelKey(null), false);
  });

  it('resolves custom translator overrides and falls back to DEFAULT_PLAYER_CHROME_LABELS when undefined', () => {
    const t = (key: string): string | undefined =>
      key === PLAYER_CHROME_LABEL_KEY.ENDSLATE_PLAY_NEXT ? 'Reproducir siguiente' : undefined;

    assert.equal(resolvePlayerChromeCopy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_PLAY_NEXT, t), 'Reproducir siguiente');
    assert.equal(
      resolvePlayerChromeCopy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_REPLAY, t),
      DEFAULT_PLAYER_CHROME_LABELS[PLAYER_CHROME_LABEL_KEY.ENDSLATE_REPLAY],
    );
  });
});
