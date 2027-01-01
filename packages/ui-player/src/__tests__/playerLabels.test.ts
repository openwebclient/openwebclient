import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_AUDIO_TRACK_LABEL,
  DEFAULT_PLAYER_LABELS,
  PLAYER_LABEL_KEY,
  PLAYER_LABEL_KEYS,
  isPlayerLabelKey,
  resolvePlayerLabel,
} from '#player/playerLabels';
import { renderPlayerMarkup } from '#player/template';

describe('playerLabels', () => {
  it('validates keys via isPlayerLabelKey and provides non-empty defaults for every key', () => {
    assert.equal(DEFAULT_AUDIO_TRACK_LABEL, 'Default');
    assert.ok(PLAYER_LABEL_KEYS.length >= 60);
    for (const key of PLAYER_LABEL_KEYS) {
      assert.equal(isPlayerLabelKey(key), true);
      assert.equal(typeof DEFAULT_PLAYER_LABELS[key], 'string');
      assert.ok(DEFAULT_PLAYER_LABELS[key].length > 0);
    }
    assert.equal(isPlayerLabelKey('player.unknownKey'), false);
    assert.equal(isPlayerLabelKey(null), false);
  });

  it('resolves custom i18n overrides with English fallback and renders escaped markup', () => {
    const customT = (key: string): string | undefined =>
      key === PLAYER_LABEL_KEY.PLAY ? 'Lire & <Play>' : undefined;

    assert.equal(resolvePlayerLabel(PLAYER_LABEL_KEY.PLAY, customT), 'Lire & <Play>');
    assert.equal(resolvePlayerLabel(PLAYER_LABEL_KEY.PLAY_VIDEO_ARIA, customT), 'Play video');

    const html = renderPlayerMarkup(customT);
    assert.ok(html.includes('Lire &amp; &lt;Play&gt;'));
    assert.ok(html.includes('Click to Play'));
  });
});
