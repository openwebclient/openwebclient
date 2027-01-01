import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_LAUNCHER_COPY,
  LAUNCHER_COPY_KEY,
  LAUNCHER_COPY_KEYS,
  isLauncherCopyKey,
  resolveLauncherCopy,
} from '../launcherCopy.ts';
import { renderSourceLauncherMarkup } from '../sourceLauncherMarkup.ts';

describe('launcherCopy', () => {
  it('validates keys via isLauncherCopyKey and provides non-empty defaults for every key', () => {
    assert.ok(LAUNCHER_COPY_KEYS.length >= 30);
    for (const key of LAUNCHER_COPY_KEYS) {
      assert.equal(isLauncherCopyKey(key), true);
      assert.equal(typeof DEFAULT_LAUNCHER_COPY[key], 'string');
      assert.ok(DEFAULT_LAUNCHER_COPY[key].length > 0);
    }
    assert.equal(isLauncherCopyKey('launcher.unknown'), false);
    assert.equal(isLauncherCopyKey(42), false);
  });

  it('resolves custom translator overrides with fallback and escapes rendered markup', () => {
    const customT = (key: string): string | undefined =>
      key === LAUNCHER_COPY_KEY.LOCAL_HEADING ? 'Fichiers <Locaux>' : undefined;

    assert.equal(resolveLauncherCopy(LAUNCHER_COPY_KEY.LOCAL_HEADING, customT), 'Fichiers <Locaux>');
    assert.equal(resolveLauncherCopy(LAUNCHER_COPY_KEY.PLAY_URL, customT), 'Play');

    const html = renderSourceLauncherMarkup('https://gw.local', customT);
    assert.ok(html.includes('<h2>Fichiers &lt;Locaux&gt;</h2>'));
    assert.ok(html.includes('Open Network Stream'));
  });
});
