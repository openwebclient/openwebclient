import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import {
  emitShakaErrorEvent,
  readShakaAudioLanguages,
  selectShakaAudioLanguage,
  selectShakaTextTrack,
} from '#playback-driver-shaka/trackHelpers';

describe('shaka/trackHelpers', () => {
  it('reads/selects audio & text tracks and emits quota/decode error classifications', () => {
    const selectedAudio: unknown[] = [];
    const selectedText: unknown[] = [];
    const visibility: boolean[] = [];

    const player = {
      attach: async () => {},
      configure: () => {},
      load: async () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      destroy: async () => {},
      getAudioTracks: () => [{ id: 1, language: 'en' }, { id: 2, language: 'ja' }],
      selectAudioTrack: (t: unknown) => selectedAudio.push(t),
      getTextTracks: () => [{ id: 10, language: 'es' }],
      selectTextTrack: (t: unknown) => selectedText.push(t),
      setTextTrackVisibility: (v: boolean) => visibility.push(v),
    };

    assert.deepEqual(readShakaAudioLanguages(player), ['en', 'ja']);
    selectShakaAudioLanguage(player, 'ja-JP');
    assert.equal(Reflect.get(selectedAudio[0] as object, 'language'), 'ja');

    selectShakaTextTrack(player, 'es-419');
    assert.equal(visibility[0], true);
    assert.equal(Reflect.get(selectedText[0] as object, 'language'), 'es');

    selectShakaTextTrack(player, 'off');
    assert.equal(selectedText[1], null);
    assert.equal(visibility[1], false);

    const bus = createEventBus();
    const emitted: string[] = [];
    bus.on('playback:quota-exceeded', () => emitted.push('quota'));
    bus.on('playback:decode-error', () => emitted.push('decode'));

    emitShakaErrorEvent(bus, { detail: { code: 3016, message: 'QuotaExceededError' } });
    emitShakaErrorEvent(bus, { detail: { code: 3015, message: 'MEDIA_ERR_DECODE' } });
    assert.deepEqual(emitted, ['quota', 'decode']);
  });
});
