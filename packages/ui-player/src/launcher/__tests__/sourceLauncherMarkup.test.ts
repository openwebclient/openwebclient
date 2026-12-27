import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatFileSize,
  renderLocalPlaylistHtml,
  renderSourceLauncherMarkup,
  SAMPLE_SOURCE_PRESETS,
} from '@openwebclient/ui-player/launcher/sourceLauncherMarkup';

describe('sourceLauncherMarkup', () => {
  it('formats file sizes, renders local playlist items, and includes verified presets', () => {
    assert.equal(formatFileSize(0), '0 B');
    assert.equal(formatFileSize(2048), '2 KB');
    assert.equal(formatFileSize(5 * 1024 * 1024), '5.0 MB');
    assert.ok(SAMPLE_SOURCE_PRESETS.length >= 4);

    const listHtml = renderLocalPlaylistHtml(
      [{ id: '1', name: 'ep1.mp4', sizeBytes: 4096, objectUrl: 'blob:1', mimeType: 'video/mp4' }],
      0,
    );
    assert.ok(listHtml.includes('▶ ep1.mp4'));

    const markup = renderSourceLauncherMarkup('https://gw.local');
    assert.ok(markup.includes('<sbc-video-player id="source-player">'));
    assert.ok(markup.includes('https://gw.local'));
  });
});
