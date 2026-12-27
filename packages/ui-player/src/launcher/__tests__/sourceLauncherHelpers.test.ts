import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  bindSourceLauncherEvents,
  isSubtitleFileName,
  parseLauncherFiles,
  readStoredGatewayUrl,
  writeStoredGatewayUrl,
} from '@openwebclient/ui-player/launcher/sourceLauncherHelpers';
import { asDomDouble, MockShadowRoot } from '#test-harness';

describe('sourceLauncherHelpers', () => {
  it('identifies subtitle filenames, pairs local files, and binds launcher DOM events', async () => {
    assert.equal(isSubtitleFileName('ep01.vtt'), true);
    assert.equal(isSubtitleFileName('ep01.srt'), true);
    assert.equal(isSubtitleFileName('ep01.mp4'), false);
    assert.equal(readStoredGatewayUrl(), '');
    writeStoredGatewayUrl('https://gw.local/hls');

    const origCreate = URL.createObjectURL;
    URL.createObjectURL = (blob: Blob | MediaSource) => `blob:test/${'name' in blob ? String(blob.name) : 'file'}`;
    try {
      const subFile = asDomDouble<File>({ name: 'sub.vtt', size: 12, type: 'text/vtt', text: async () => 'WEBVTT' });
      const vidFile = asDomDouble<File>({ name: 'movie.mp4', size: 1024, type: 'video/mp4' });
      const parsed = await parseLauncherFiles([subFile, vidFile], null);
      assert.equal(parsed.addedMedia.length, 1);
      assert.equal(parsed.addedMedia[0]?.subtitleName, 'sub.vtt');
    } finally {
      URL.createObjectURL = origCreate;
    }

    const root = new MockShadowRoot();
    root.innerHTML = `
      <form id="source-url-form">
        <input id="source-url-input" value="https://cdn.example.com/a.m3u8" />
        <select id="source-format"></select>
        <input id="source-sub-input" value="" />
        <input id="gateway-url-input" value="" />
      </form>
      <button id="btn-prev-track"></button>
      <button id="btn-next-track"></button>
      <button id="btn-clear-queue"></button>
      <button data-preset-id="hls-bbb"></button>
    `;
    const calls: string[] = [];
    bindSourceLauncherEvents(asDomDouble<ShadowRoot>(root), {
      onAddFiles: () => calls.push('add'),
      onGatewayChange: () => calls.push('gw'),
      onPlayNetwork: (url) => calls.push(`play:${url}`),
      onPrevTrack: () => calls.push('prev'),
      onNextTrack: () => calls.push('next'),
      onClearQueue: () => calls.push('clear'),
    });
    root.querySelector('button[data-preset-id]')?.click();
    assert.ok(calls.some((c) => c.startsWith('play:https://')));
  });
});
