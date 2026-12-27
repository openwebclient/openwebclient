import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bindLiveTvGuideEvents } from '@openwebclient/ui-ecosystem/helpers/liveTvEvents';
import { asDomDouble, MockElement } from '#test-harness';

describe('liveTvEvents', () => {
  it('binds IPTV form submit, preset click, and channel action events', () => {
    const dispatched: Array<{ type: string; detail?: Record<string, unknown> }> = [];
    const host = asDomDouble<EventTarget>({
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent(ev: { type: string; detail?: Record<string, unknown> }) {
        dispatched.push(ev);
        return true;
      },
    });

    const form = new MockElement('form', { id: 'iptv-m3u-form' });
    const urlInput = new MockElement('input', { id: 'iptv-m3u-url' });
    urlInput.value = 'https://iptv.example.com/list.m3u';
    const presetBtn = new MockElement('button', { 'data-m3u-preset': 'https://iptv.example.com/news.m3u', 'data-m3u-label': 'News' });
    const actionBtn = new MockElement('button', { 'data-action': 'tune', 'data-channel': 'ch-1', 'data-stream': 'https://cdn.example.com/ch1.m3u8', 'data-name': 'News 1' });

    const root = asDomDouble<ShadowRoot>({
      querySelector(sel: string) {
        if (sel === '#iptv-m3u-form') return form;
        if (sel === '#iptv-m3u-url') return urlInput;
        return null;
      },
      querySelectorAll(sel: string) {
        if (sel === 'button[data-m3u-preset]') return [presetBtn];
        if (sel === 'button[data-action]') return [actionBtn];
        return [];
      },
    });

    const loaded: Array<{ url: string; label?: string }> = [];
    bindLiveTvGuideEvents(host, root, {
      onLoadUrl: (url, label) => loaded.push(label ? { url, label } : { url }),
      onImportFileText: () => {},
    });

    form.dispatchEvent({ type: 'submit' });
    presetBtn.click();
    actionBtn.click();

    assert.deepEqual(loaded, [
      { url: 'https://iptv.example.com/list.m3u' },
      { url: 'https://iptv.example.com/news.m3u', label: 'News' },
    ]);
    assert.equal(dispatched[0]?.type, 'sbc-livetv-action');
    assert.equal(dispatched[0]?.detail?.['action'], 'tune');
  });
});
