import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runLiveBrowserCheck } from '../verifyLiveBrowser.ts';

describe('verifyLiveBrowser', () => {
  it('fails fast when no Chromium/Chrome binary exists in candidate paths', async () => {
    await assert.rejects(
      () => runLiveBrowserCheck('http://127.0.0.1:4173', ['/nonexistent/path/to/chrome']),
      /Headless Chromium\/Chrome binary not found/,
    );
  });
});
