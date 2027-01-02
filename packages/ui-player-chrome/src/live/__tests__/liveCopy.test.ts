import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_LIVE_LABELS,
  LIVE_LABEL_KEY,
  LIVE_LABEL_KEYS,
  isLiveLabelKey,
  resolveLiveCopy,
} from '@openwebclient/ui-player-chrome';

describe('liveCopy', () => {
  it('freezes LIVE_LABEL_KEY and DEFAULT_LIVE_LABELS with exhaustive key coverage', () => {
    assert.equal(Object.isFrozen(LIVE_LABEL_KEY), true);
    assert.equal(Object.isFrozen(DEFAULT_LIVE_LABELS), true);
    assert.ok(LIVE_LABEL_KEYS.length >= 30);

    for (const key of LIVE_LABEL_KEYS) {
      assert.equal(isLiveLabelKey(key), true);
      assert.equal(typeof DEFAULT_LIVE_LABELS[key], 'string');
      assert.ok(DEFAULT_LIVE_LABELS[key].length > 0);
      assert.equal(resolveLiveCopy(key), DEFAULT_LIVE_LABELS[key]);
    }

    assert.equal(isLiveLabelKey('playerChrome.live.unknown'), false);
    assert.equal(isLiveLabelKey(null), false);
  });

  it('resolves custom translator overrides and falls back to DEFAULT_LIVE_LABELS when undefined', () => {
    const t = (key: string): string | undefined =>
      key === LIVE_LABEL_KEY.COUNTDOWN_WATCH_LIVE ? 'Ver en vivo' : undefined;

    assert.equal(resolveLiveCopy(LIVE_LABEL_KEY.COUNTDOWN_WATCH_LIVE, t), 'Ver en vivo');
    assert.equal(
      resolveLiveCopy(LIVE_LABEL_KEY.COUNTDOWN_BACK_TO_GUIDE, t),
      DEFAULT_LIVE_LABELS[LIVE_LABEL_KEY.COUNTDOWN_BACK_TO_GUIDE],
    );
  });
});
