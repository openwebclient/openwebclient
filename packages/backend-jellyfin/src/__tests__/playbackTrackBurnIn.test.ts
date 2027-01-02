import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJellyfinPlayback } from '#jellyfin/playback';

describe('backend-jellyfin playback subtitle burn-in & parallel skip segments (#524)', () => {
  it('sets AlwaysBurnInSubtitleWhenTranscoding=false unless burn-in is requested, skips auto-populating URLs when unset/-1, and propagates subtitleRequiresServerBurnIn', async () => {
    const bodies: Array<Record<string, unknown>> = [];
    const playback = createJellyfinPlayback({
      origin: 'https://jf.local',
      state: { userId: 'u-1', accessToken: 'tok-1', currentUser: null },
      buildDeviceProfile: () => ({ Name: 'TestDevice' }),
      request: async <T>(_method: string, path: string, opts?: { body?: unknown }): Promise<T> => {
        if (path.startsWith('/MediaSegments/')) return { Items: [] } as T;
        if (opts?.body && typeof opts.body === 'object') bodies.push(opts.body as Record<string, unknown>);
        return {
          PlaySessionId: 'ps-1',
          MediaSources: [{
            Id: 'ms-1',
            SupportsDirectPlay: true,
            MediaStreams: [
              { Type: 'Video', Index: 0, Codec: 'h264' },
              { Type: 'Audio', Index: 1, Codec: 'aac', Language: 'eng', IsDefault: true },
              { Type: 'Subtitle', Index: 2, Codec: 'pgssub', Language: 'eng', IsDefault: true },
              { Type: 'Subtitle', Index: 3, Codec: 'srt', Language: 'eng', IsDefault: false },
            ],
          }],
        } as T;
      },
    });

    const initial = await playback.resolvePlaybackInfo('ep-1');
    assert.equal(bodies[0]?.['AlwaysBurnInSubtitleWhenTranscoding'], false);
    assert.equal(bodies[0]?.['SubtitleStreamIndex'], -1);
    assert.equal(initial.assSubtitleUrl, null);
    assert.equal(initial.subtitlesUrl, null);
    assert.equal(initial.subtitleRequiresServerBurnIn, false);

    const off = await playback.resolvePlaybackInfo('ep-1', { subtitleStreamIndex: -1 });
    assert.equal(bodies[1]?.['AlwaysBurnInSubtitleWhenTranscoding'], false);
    assert.equal(off.assSubtitleUrl, null);
    assert.equal(off.subtitlesUrl, null);
    assert.equal(off.subtitleRequiresServerBurnIn, false);

    const textSub = await playback.resolvePlaybackInfo('ep-1', { subtitleStreamIndex: 3 });
    assert.equal(bodies[2]?.['AlwaysBurnInSubtitleWhenTranscoding'], false);
    assert.equal(textSub.subtitlesUrl, 'https://jf.local/Videos/ep-1/ms-1/Subtitles/3/0/Stream.vtt?api_key=tok-1');
    assert.equal(textSub.subtitleRequiresServerBurnIn, false);

    const bitmapSub = await playback.resolvePlaybackInfo('ep-1', {
      subtitleStreamIndex: 2,
      subtitleRequiresServerBurnIn: true,
    });
    assert.equal(bodies[3]?.['AlwaysBurnInSubtitleWhenTranscoding'], true);
    assert.equal(bitmapSub.subtitleRequiresServerBurnIn, true);
  });

  it('runs fetchJellyfinSkipSegments in parallel with POST /PlaybackInfo', async () => {
    const started: string[] = [];
    let releasePlaybackInfo!: () => void;
    const playbackInfoGate = new Promise<void>((resolve) => { releasePlaybackInfo = resolve; });

    const playback = createJellyfinPlayback({
      origin: 'https://jf.local',
      state: { userId: 'u-1', accessToken: 'tok-1', currentUser: null },
      buildDeviceProfile: () => ({ Name: 'TestDevice' }),
      request: async <T>(_method: string, path: string): Promise<T> => {
        started.push(path);
        if (path === '/Items/ep-par/PlaybackInfo') {
          await playbackInfoGate;
          return { PlaySessionId: 'ps-par', MediaSources: [{ Id: 'ms-par', SupportsDirectPlay: true, MediaStreams: [] }] } as T;
        }
        if (path === '/MediaSegments/ep-par') {
          return { Items: [{ Type: 'Intro', StartTicks: 100_000_000, EndTicks: 200_000_000 }] } as T;
        }
        return {} as T;
      },
    });

    const pending = playback.resolvePlaybackInfo('ep-par');
    await Promise.resolve();
    assert.ok(started.includes('/Items/ep-par/PlaybackInfo'));
    assert.ok(started.includes('/MediaSegments/ep-par'));
    releasePlaybackInfo();
    const result = await pending;
    assert.equal(result.skipSegments.length, 1);
  });
});
