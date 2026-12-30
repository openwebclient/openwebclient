import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPlaybackActionController } from '../playbackActionController.ts';

describe('app-kit/player/playbackActionController', () => {
  it('runs begin -> load -> navigate -> mount -> loadMedia -> settle lifecycle', async () => {
    const events: string[] = [];
    let busyState: boolean | null = null;
    let streamLoaded = false;

    const item = {
      id: 'ep-1',
      title: 'Episode 1',
      streamUrl: 'https://cdn.invalid/ep1.m3u8',
      streamFormat: 'hls',
      durationSec: 1200,
      posterUrl: 'https://cdn.invalid/p.jpg',
    };

    const playItem = createPlaybackActionController({
      defaultSource: 'details',
      navigate: (path) => { events.push(`nav:${path}`); },
      notify: (msg) => { events.push(`notify:${msg}`); },
      feedback: {
        begin: (_a, msg) => { events.push(`begin:${msg}`); return true; },
        settle: (_a, msg) => { events.push(`settle:${msg}`); },
        fail: (_a, msg) => { events.push(`fail:${msg}`); },
      },
      getDeviceContext: () => ({ profile: 'desktop' }),
      eventBus: {},
      getActiveItems: () => [item],
      setActivePlayingItem: (active) => { events.push(`active:${active?.id ?? 'none'}`); },
      getPlayer: () => ({ load: (loaded) => { events.push(`playerLoad:${loaded.id}`); } }),
      setStreamLoaded: (loaded) => { streamLoaded = loaded; },
      ensurePlayerMounted: async () => ({
        loadMedia: async (opts) => {
          events.push(`loadMedia:${opts.posterUrl}:${opts.subtitlesText}`);
          return true;
        },
      }),
      renderState: () => { events.push('render'); },
      setBusy: (_s, _id, busy) => { busyState = busy; },
      buildSubtitlesText: () => 'WEBVTT',
    });

    await playItem(item);
    assert.equal(streamLoaded, true);
    assert.equal(busyState, false);
    assert.ok(events.includes('nav:/player/ep-1'));
    assert.ok(events.includes('loadMedia:https://cdn.invalid/p.jpg:WEBVTT'));
    assert.ok(events.includes('settle:Now playing: Episode 1'));

    await playItem(item, 'details', { startTimeSec: 120 });
    assert.ok(events.includes('nav:/player/ep-1?t=120'));
  });

  it('resolves playbackInfo and forwards authenticated ASS/VTT subtitle URLs when hasEmbeddedSubtitles is true', async () => {
    let loadedOpts: Record<string, unknown> | null = null;
    const item = {
      id: 'mkv-1',
      title: 'MKV Episode',
      streamUrl: 'https://jf.local/Videos/mkv-1/stream?Static=true',
      streamFormat: 'direct',
      durationSec: 1400,
      hasEmbeddedSubtitles: true,
    };

    const playItem = createPlaybackActionController({
      defaultSource: 'details',
      navigate: () => {},
      notify: () => {},
      feedback: { begin: () => true, settle: () => {}, fail: () => {} },
      getDeviceContext: () => ({ profile: 'desktop' }),
      eventBus: {},
      getActiveItems: () => [item],
      setActivePlayingItem: () => {},
      getPlayer: () => ({ load: () => {} }),
      setStreamLoaded: () => {},
      ensurePlayerMounted: async () => ({
        loadMedia: async (opts) => {
          loadedOpts = { ...opts };
          return true;
        },
      }),
      renderState: () => {},
      resolvePlaybackInfo: async () => ({
        assSubtitleUrl: 'https://jf.local/Videos/mkv-1/src-1/Subtitles/2/Stream.ass?api_key=tok',
        subtitlesUrl: 'https://jf.local/Videos/mkv-1/src-1/Subtitles/3/0/Stream.vtt?api_key=tok',
        fontAttachmentUrls: ['https://jf.local/Videos/mkv-1/src-1/Attachments/4?api_key=tok'],
        subtitleTracks: ['off', 'eng'],
      }),
    });

    await playItem(item);
    assert.equal(loadedOpts?.['assSubtitleUrl'], 'https://jf.local/Videos/mkv-1/src-1/Subtitles/2/Stream.ass?api_key=tok');
    assert.equal(loadedOpts?.['subtitlesUrl'], 'https://jf.local/Videos/mkv-1/src-1/Subtitles/3/0/Stream.vtt?api_key=tok');
    assert.deepEqual(loadedOpts?.['fontAttachmentUrls'], ['https://jf.local/Videos/mkv-1/src-1/Attachments/4?api_key=tok']);
    assert.deepEqual(loadedOpts?.['subtitleTracks'], ['off', 'eng']);
  });
});
