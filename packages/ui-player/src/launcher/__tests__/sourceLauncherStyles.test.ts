import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SOURCE_LAUNCHER_STYLES } from '@openwebclient/ui-player/launcher/sourceLauncherStyles';

describe('sourceLauncherStyles', () => {
  it('exports non-empty stylesheet rules for SbcSourceLauncher', () => {
    assert.equal(typeof SOURCE_LAUNCHER_STYLES, 'string');
    assert.ok(SOURCE_LAUNCHER_STYLES.includes('.launcher-grid'));
    assert.ok(SOURCE_LAUNCHER_STYLES.includes('.dropzone'));
  });
});
