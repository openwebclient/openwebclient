import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { PLAYER_EVENT } from '@openwebclient/data-types/player';
import { createShakaEngineAdapter } from '#playback-driver-shaka/createShakaEngineAdapter';

function createMockVideoElement() {
  const listeners = new Map<string, (ev?: unknown) => void>();
  return {
    currentTime: 0,
    duration: 120,
    playbackRate: 1,
    src: '',
    addEventListener(name: string, fn: (ev: unknown) => void) {
      listeners.set(name, fn);
    },
    removeEventListener(name: string) {
      listeners.delete(name);
    },
  };
}

describe('createShakaEngineAdapter', () => {
  it('configures Shaka ABR/DRM, emits playback:bitrate-changed & playback:error, and cleans up on destroy', async () => {
    const eventBus = createEventBus();
    const events: Array<[string, unknown]> = [];
    eventBus.on('playback:bitrate-changed', (ev) => {
      const height = ev && typeof ev === 'object' ? Reflect.get(ev, 'height') : undefined;
      events.push(['abr', height]);
    });
    eventBus.on('playback:error', (ev) => {
      const code = ev && typeof ev === 'object' ? Reflect.get(ev, 'code') : undefined;
      events.push(['err', code]);
    });

    const listeners = new Map<string, (ev?: unknown) => void>();
    let destroyed = false;
    class FakeShakaPlayer {
      static isBrowserSupported() { return true; }
      async attach() {}
      configure() {}
      async load() {}
      addEventListener(name: string, fn: (ev: unknown) => void) { listeners.set(name, fn); }
      removeEventListener(name: string) { listeners.delete(name); }
      getVariantTracks() { return [{ active: true, height: 1080, bandwidth: 4500000, videoCodec: 'avc1' }]; }
      getAudioLanguages() { return ['en', 'ja']; }
      async destroy() { destroyed = true; }
    }

    const adapter = await createShakaEngineAdapter({
      videoElement: createMockVideoElement(),
      streamUrl: 'https://cdn.example.com/stream.mpd',
      shakaModule: { Player: FakeShakaPlayer },
      eventBus,
    });

    listeners.get('adaptation')?.();
    listeners.get('error')?.({ detail: { code: 3016, message: 'Decode failed' } });
    assert.deepEqual(adapter.getAudioLanguages?.(), ['en', 'ja']);
    assert.deepEqual(events, [['abr', 1080], ['err', 3016]]);

    await adapter.destroy?.();
    assert.equal(destroyed, true);
  });

  it('exposes sorted quality levels and configures dynamic ABR maxHeight ceilings', async () => {
    const configurations: Array<Record<string, unknown>> = [];
    const listeners = new Map<string, (ev?: unknown) => void>();
    class QualityShakaPlayer {
      static isBrowserSupported() { return true; }
      async attach() {}
      configure(config: Record<string, unknown>) { configurations.push(config); return true; }
      async load() {}
      addEventListener(name: string, fn: (ev: unknown) => void) { listeners.set(name, fn); }
      removeEventListener(name: string) { listeners.delete(name); }
      getVariantTracks() {
        return [
          { active: true, height: 1080, bandwidth: 5_000_000 },
          { active: false, height: 480, bandwidth: 900_000 },
          { active: false, height: 720, bandwidth: 2_200_000 },
        ];
      }
      async destroy() {}
    }

    const adapter = await createShakaEngineAdapter({
      videoElement: createMockVideoElement(),
      streamUrl: 'https://cdn.example.com/stream.mpd',
      shakaModule: { Player: QualityShakaPlayer },
    });

    assert.deepEqual(adapter.getQualityLevels?.(), [
      { height: 480, bandwidth: 900_000 },
      { height: 720, bandwidth: 2_200_000 },
      { height: 1080, bandwidth: 5_000_000 },
    ]);
    assert.equal(adapter.setQualityCeiling?.(720), true);
    assert.deepEqual(configurations.at(-1), { abr: { enabled: true, restrictions: { maxHeight: 720 } } });
    assert.equal(adapter.setQualityCeiling?.(null), true);
    assert.deepEqual(configurations.at(-1), { abr: { enabled: true, restrictions: { maxHeight: Number.POSITIVE_INFINITY } } });
    await adapter.destroy?.();
  });

  it('discovers live CEA-608/WebVTT tracks on trackschanged and matches language prefixes or und fallback', async () => {
    const eventBus = createEventBus();
    const trackEvents: unknown[] = [];
    eventBus.on(PLAYER_EVENT.TRACKS_CHANGED, (ev) => trackEvents.push(ev));

    const listeners = new Map<string, (ev?: unknown) => void>();
    const calls: Array<[string, unknown]> = [];
    let tracks: Array<{ id?: number; language?: string; originalTextId?: string; label?: string }> = [
      { id: 1, language: 'en', label: 'English' },
      { id: 2, language: 'und', originalTextId: 'CC1', label: 'Closed Captions 1' },
    ];

    class FakeLiveShakaPlayer {
      static isBrowserSupported() { return true; }
      async attach() {}
      configure() {}
      async load() {}
      addEventListener(name: string, fn: (ev: unknown) => void) { listeners.set(name, fn); }
      removeEventListener(name: string) { listeners.delete(name); }
      getAudioLanguages() { return ['ja', 'en-us']; }
      getTextTracks() { return tracks; }
      setTextTrackVisibility(v: boolean) { calls.push(['vis', v]); }
      selectTextTrack(t: unknown) { calls.push(['track', t]); }
      selectTextLanguage(l: string) { calls.push(['lang', l]); }
      isLive() { return true; }
      seekRange() { return { start: 100, end: 180 }; }
      async destroy() {}
    }

    const adapter = await createShakaEngineAdapter({
      videoElement: createMockVideoElement(),
      streamUrl: 'https://live.example.com/master.m3u8',
      shakaModule: { Player: FakeLiveShakaPlayer },
      eventBus,
    });

    assert.equal(adapter.isLive?.(), true);
    assert.deepEqual(adapter.getSeekRange?.(), { start: 100, end: 180 });

    listeners.get('trackschanged')?.();
    assert.equal(trackEvents.length, 1);

    adapter.selectTextTrack?.('en-US');
    assert.deepEqual(calls.slice(0, 3), [['vis', true], ['track', tracks[0]], ['lang', 'en']]);

    tracks = [{ id: 2, language: 'und', originalTextId: 'CC1', label: 'Closed Captions 1' }];
    adapter.selectTextTrack?.('en-US');
    assert.deepEqual(calls.slice(3, 6), [['vis', true], ['track', tracks[0]], ['lang', 'und']]);

    adapter.selectTextTrack?.('off');
    assert.deepEqual(calls.at(-1), ['vis', false]);
    await adapter.destroy?.();
  });

  it('supports pure Shaka v5 getAudioTracks/selectAudioTrack and selectTextTrack(null) without v4 methods', async () => {
    const eventBus = createEventBus();
    const trackEvents: unknown[] = [];
    eventBus.on(PLAYER_EVENT.TRACKS_CHANGED, (ev) => trackEvents.push(ev));

    const listeners = new Map<string, (ev?: unknown) => void>();
    const selectedAudio: unknown[] = [];
    const selectedText: unknown[] = [];
    const audioTracks = [
      { id: 10, language: 'en', label: 'English' },
      { id: 11, language: 'ja', label: 'Japanese' },
    ];
    const textTracks = [
      { id: 1, language: 'en', label: 'English' },
      { id: 2, language: 'fr', label: 'French' },
    ];

    class FakeShakaV5Player {
      static isBrowserSupported() { return true; }
      async attach() {}
      configure() {}
      async load() {}
      addEventListener(name: string, fn: (ev: unknown) => void) { listeners.set(name, fn); }
      removeEventListener(name: string) { listeners.delete(name); }
      getAudioTracks() { return audioTracks; }
      selectAudioTrack(track: unknown) { selectedAudio.push(track); }
      getTextTracks() { return textTracks; }
      selectTextTrack(track: unknown) { selectedText.push(track); }
      async destroy() {}
    }

    const adapter = await createShakaEngineAdapter({
      videoElement: createMockVideoElement(),
      streamUrl: 'https://cdn.example.com/sintel/dash.mpd',
      shakaModule: { Player: FakeShakaV5Player },
      eventBus,
    });

    assert.deepEqual(adapter.getAudioLanguages?.(), ['en', 'ja']);
    adapter.selectAudioLanguage?.('ja-JP');
    assert.equal(selectedAudio[0], audioTracks[1]);

    listeners.get('textchanged')?.();
    assert.equal(trackEvents.length, 1);

    adapter.selectTextTrack?.('fr-FR');
    assert.equal(selectedText[0], textTracks[1]);

    adapter.selectTextTrack?.('off');
    assert.equal(selectedText[1], null);
    await adapter.destroy?.();
  });

  it('unwraps getMediaElement wrappers so Shaka attach and legacy constructor receive the real media element', async () => {
    const realElement = createMockVideoElement();
    const wrapper = {
      src: '',
      currentTime: 0,
      duration: 120,
      playbackRate: 1,
      getMediaElement: () => realElement,
    };
    const attachTargets: unknown[] = [];
    const loaded: string[] = [];

    class RecordingShakaPlayer {
      static isBrowserSupported() { return true; }
      async attach(video: unknown) { attachTargets.push(video); }
      configure() {}
      async load(url: string) { loaded.push(url); }
      addEventListener() {}
      removeEventListener() {}
      async destroy() {}
    }

    await createShakaEngineAdapter({
      videoElement: wrapper,
      streamUrl: 'https://cdn.example.com/live.m3u8',
      shakaModule: { Player: RecordingShakaPlayer },
    });
    assert.equal(attachTargets.length, 1);
    assert.equal(attachTargets[0], realElement);
    assert.notEqual(attachTargets[0], wrapper);
    assert.deepEqual(loaded, ['https://cdn.example.com/live.m3u8']);

    const constructorTargets: unknown[] = [];
    class LegacyRecordingShakaPlayer {
      static isBrowserSupported() { return true; }
      attach?: (video: unknown) => Promise<void>;
      constructor(video?: unknown) { constructorTargets.push(video); }
      configure() {}
      async load() {}
    }
    await createShakaEngineAdapter({
      videoElement: wrapper,
      streamUrl: 'https://cdn.example.com/live.m3u8',
      shakaModule: { Player: LegacyRecordingShakaPlayer },
    });
    assert.equal(constructorTargets.length, 1);
    assert.equal(constructorTargets[0], realElement);

    const invalidWrapper = { ...wrapper, getMediaElement: () => ({}) };
    await assert.rejects(
      () => createShakaEngineAdapter({
        videoElement: invalidWrapper,
        streamUrl: 'https://cdn.example.com/live.m3u8',
        shakaModule: { Player: RecordingShakaPlayer },
      }),
      /must return a media element/,
    );
  });

  it('times out never-settling attach/load, destroys the player, and reports a timeout error', async () => {
    let destroyedLoad = false;
    class HangingLoadPlayer {
      static isBrowserSupported() { return true; }
      async attach() {}
      configure() {}
      load() { return new Promise<void>(() => {}); }
      addEventListener() {}
      removeEventListener() {}
      async destroy() { destroyedLoad = true; }
    }

    await assert.rejects(
      () => createShakaEngineAdapter({
        videoElement: createMockVideoElement(),
        streamUrl: 'https://cdn.example.com/live.m3u8',
        shakaModule: { Player: HangingLoadPlayer },
        loadTimeoutMs: 20,
      }),
      /Stream load timed out after 20 ms/,
    );
    assert.equal(destroyedLoad, true);

    let destroyedAttach = false;
    class HangingAttachPlayer {
      static isBrowserSupported() { return true; }
      attach() { return new Promise<void>(() => {}); }
      configure() {}
      async load() {}
      addEventListener() {}
      removeEventListener() {}
      async destroy() { destroyedAttach = true; }
    }

    await assert.rejects(
      () => createShakaEngineAdapter({
        videoElement: createMockVideoElement(),
        streamUrl: 'https://cdn.example.com/live.m3u8',
        shakaModule: { Player: HangingAttachPlayer },
        loadTimeoutMs: 20,
      }),
      /Stream load timed out after 20 ms/,
    );
    assert.equal(destroyedAttach, true);
  });

  it('validates required options and browser support, and handles legacy constructor', async () => {
    const stubVideo = () => ({ src: '', currentTime: 0, duration: 0, playbackRate: 1 });
    await assert.rejects(() => createShakaEngineAdapter({}), /requires a videoElement/);
    await assert.rejects(() => createShakaEngineAdapter({ videoElement: stubVideo() }), /requires a streamUrl/);

    const unsupportedMod = {
      Player: class {
        attach?: (video: unknown) => Promise<void>;
        constructor(_video?: unknown) {}
        static isBrowserSupported() { return false; }
        async load() {}
      },
    };
    await assert.rejects(
      () => createShakaEngineAdapter({ videoElement: stubVideo(), streamUrl: 'https://cdn/m.mpd', shakaModule: unsupportedMod }),
      /not supported/i,
    );

    const bus = createEventBus();
    const events: Array<[string, unknown]> = [];
    bus.on('playback:error', (d) =>
      events.push(['err', d && typeof d === 'object' ? Reflect.get(d, 'code') : undefined]),
    );
    bus.on('playback:bitrate-changed', (d) =>
      events.push(['abr', d && typeof d === 'object' ? Reflect.get(d, 'height') : undefined]),
    );

    const listeners = new Map<string, (ev?: unknown) => void>();
    const selected: Array<[string, unknown?]> = [];
    class LegacyShakaPlayer {
      attach?: (video: unknown) => Promise<void>;
      constructor(_video?: unknown) {}
      static isBrowserSupported() { return true; }
      configure() {}
      async load() {}
      addEventListener(type: string, fn: (ev: unknown) => void) { listeners.set(type, fn); }
      removeEventListener(type: string) { listeners.delete(type); }
      getVariantTracks() { return [{ active: true, height: 1080, bandwidth: 5_000_000, videoCodec: 'avc1' }]; }
      getAudioLanguages() { return ['en', 'ja']; }
      selectAudioLanguage(l: string) { selected.push(['audio', l]); }
      getTextTracks() { return [{ language: 'en' }]; }
      setTextTrackVisibility(v: boolean) { selected.push(['vis', v]); }
      selectTextLanguage(l: string) { selected.push(['text', l]); }
      getStats() { return { estimatedBandwidth: 5_000_000 }; }
      async destroy() { selected.push(['destroy']); }
    }

    const adapter = await createShakaEngineAdapter({
      videoElement: stubVideo(),
      streamUrl: 'https://cdn.example/m.mpd',
      shakaModule: { Player: LegacyShakaPlayer, polyfill: { installAll() {} } },
      eventBus: bus,
    });

    assert.deepEqual(adapter.getAudioLanguages?.(), ['en', 'ja']);
    assert.equal(adapter.getTextTracks?.().length, 1);
    const stats = adapter.getStats?.();
    assert.equal(stats && typeof stats === 'object' ? Reflect.get(stats, 'estimatedBandwidth') : undefined, 5_000_000);
    adapter.selectAudioLanguage?.('ja');
    adapter.selectTextTrack?.('en');
    adapter.selectTextTrack?.('off');

    listeners.get('error')?.({ detail: { code: 6001, message: 'DRM timeout' } });
    listeners.get('adaptation')?.();

    await adapter.destroy?.();
    assert.deepEqual(events, [['err', 6001], ['abr', 1080]]);
    assert.ok(selected.some((s) => s[0] === 'vis' && s[1] === false));
    assert.ok(selected.some((s) => s[0] === 'destroy'));
  });
});
