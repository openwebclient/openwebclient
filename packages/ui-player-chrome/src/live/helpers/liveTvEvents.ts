import { emitComponentEvent, readElementValue, writeElementValue } from '@openwebclient/ui-kit/dom-utils';
import { PLAYER_CHROME_DATA_ATTR, PLAYER_CHROME_EVENT } from '../../playerChromeProtocol.ts';

/** Binds IPTV M3U form, file picker, preset buttons, and channel tune/DVR actions. */
export const bindLiveTvGuideEvents = (
  host: EventTarget,
  root: ShadowRoot,
  actions: {
    onLoadUrl: (url: string, label?: string) => void;
    onImportFileText: (text: string, name: string) => void;
  },
): void => {
  const form = root.querySelector('#iptv-m3u-form');
  const urlInput = root.querySelector('#iptv-m3u-url');
  const fileInput = root.querySelector('#m3u-file-input');

  form?.addEventListener('submit', (e: Event) => {
    e.preventDefault();
    const raw = readElementValue(urlInput).trim();
    if (raw) actions.onLoadUrl(raw);
  });

  root.querySelector('#btn-m3u-file')?.addEventListener('click', () => {
    const clickFn: unknown = fileInput ? Reflect.get(fileInput, 'click') : null;
    if (typeof clickFn === 'function') Reflect.apply(clickFn, fileInput, []);
  });

  fileInput?.addEventListener('change', async () => {
    const files: unknown = Reflect.get(fileInput, 'files');
    const first: unknown = files && typeof files === 'object' ? Reflect.get(files, '0') : null;
    if (first && typeof first === 'object') {
      const textFn: unknown = Reflect.get(first, 'text');
      const nameVal: unknown = Reflect.get(first, 'name');
      if (typeof textFn === 'function') {
        const text: unknown = await Reflect.apply(textFn, first, []);
        if (typeof text === 'string') actions.onImportFileText(text, typeof nameVal === 'string' ? nameVal : 'playlist.m3u');
      }
    }
    writeElementValue(fileInput, '');
  });

  root.querySelectorAll('button[data-m3u-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const presetUrl = btn.getAttribute('data-m3u-preset') || '';
      const presetLabel = btn.getAttribute('data-m3u-label') || undefined;
      actions.onLoadUrl(presetUrl, presetLabel);
    });
  });

  root.querySelectorAll(`button[${PLAYER_CHROME_DATA_ATTR.ACTION}]`).forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-disabled') === 'true') return;
      emitComponentEvent(host, PLAYER_CHROME_EVENT.LIVETV_ACTION, {
        action: btn.getAttribute(PLAYER_CHROME_DATA_ATTR.ACTION),
        channelId: btn.getAttribute('data-channel'),
        streamUrl: btn.getAttribute('data-stream') || undefined,
        programId: btn.getAttribute('data-program'),
        timerId: btn.getAttribute('data-timer'),
        name: btn.getAttribute('data-name'),
      });
    });
  });
};
