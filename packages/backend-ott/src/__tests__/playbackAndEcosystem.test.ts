import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TRACK_SWITCH_MODE } from '@openwebclient/data-types/backend';
import { createJsonHttpClient } from '@openwebclient/transport/http';
import { createStreamingOttPlaybackAndEcosystem } from '#ott/playbackAndEcosystem';

describe('createStreamingOttPlaybackAndEcosystem', () => {
  it('should resolve OTT playback streams, report progress/stop, query liveTv & downloads, and reject unsupported capabilities', async () => {
    const calls: Array<{ method: string; path: string; search: string }> = [];
    const request = createJsonHttpClient({
      origin: 'https://ott.local',
      fetchImpl: async (url, init) => {
        const parsed = new URL(url);
        calls.push({ method: init?.method || 'GET', path: parsed.pathname, search: parsed.search });
        let payload: unknown = { items: [{ id: 'ch-1', title: 'Live 1', kind: 'LIVE' }] };
        if (parsed.pathname.endsWith('/play')) {
          payload = {
            url: 'https://cdn.ott/ott-1.mpd',
            token: 'lease-1',
            max_concurrent_streams: 3,
            active_streams: 1,
          };
        } else if (parsed.pathname === '/content/v2/live/schedule') {
          payload = { programs: [{ id: 'epg-1' }] };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => payload,
        };
      },
    });

    const sut = createStreamingOttPlaybackAndEcosystem({
      request,
      deviceContext: {
        playbackProfile: {
          maxBitrateKbps: 8000,
          bufferGoalSec: 30,
          gapJumpToleranceSec: 0.5,
          lowMemoryMode: false,
          reduceVideoMemory: false,
          legacyDeviceCompatibility: false,
          adVideoFormats: ['mp4'],
          adVideoMaxResolution: 1080,
          adVideoMaxBitrate: 5000,
          drmSystems: ['com.widevine.alpha'],
        },
      },
    });

    const play = await sut.playback.resolvePlaybackInfo('ott-1');
    assert.equal(play.streamUrl, 'https://cdn.ott/ott-1.mpd');
    assert.equal(play.maxConcurrentStreams, 3);
    assert.equal(play.audioTrackDescriptors?.[0]?.switchMode, TRACK_SWITCH_MODE.IN_BAND);
    assert.equal(play.subtitleTrackDescriptors?.[0]?.switchMode, TRACK_SWITCH_MODE.SIDECAR);
    assert.ok(calls[0]?.search.includes('max_bitrate=8000'));

    const session = await sut.playback.resolveSession({ itemId: 'ott-1', audioTrackId: 'ja-JP', subtitleTrackId: null });
    assert.equal(session.url, 'https://cdn.ott/ott-1.mpd');
    assert.equal(session.audioTracks[0]?.switchMode, TRACK_SWITCH_MODE.IN_BAND);

    await sut.playback.reportProgress({ itemId: 'ott-1', positionSec: 90, state: 'playing', sessionToken: 'lease-1' });
    await sut.playback.stopPlayback({ itemId: 'ott-1', positionSec: 90, sessionToken: 'lease-1' });

    assert.equal((await sut.liveTv.getChannels()).length, 1);
    assert.equal((await sut.liveTv.getGuide({ startIso: '2026-01-01' })).length, 1);
    assert.deepEqual(await sut.liveTv.listTimers(), []);
    await assert.rejects(() => sut.liveTv.scheduleTimer(), /DVR recording timers/);

    assert.deepEqual(await sut.syncPlay.listGroups(), []);
    assert.deepEqual(await sut.syncPlay.leaveGroup(), { left: true });
    await assert.rejects(() => sut.syncPlay.createGroup(), /SyncPlay/);
    await assert.rejects(() => sut.syncPlay.joinGroup(), /SyncPlay/);
    await assert.rejects(() => sut.syncPlay.sendCommand(), /SyncPlay/);

    assert.deepEqual(await sut.sessions.listRemoteSessions(), []);
    await assert.rejects(() => sut.sessions.sendRemoteCommand(), /Remote session casting/);

    await sut.downloads.requestOfflineEntitlement('ott-1');
    assert.equal((await sut.admin.getServerInfo()).managedCloud, true);
    await assert.rejects(() => sut.admin.triggerLibraryRefresh(), /Server library refresh/);
  });
});
