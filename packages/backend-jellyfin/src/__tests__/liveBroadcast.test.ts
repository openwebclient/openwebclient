import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { isPlaybackSourceDescriptor } from '@openwebclient/backend-contract/l0';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinLiveTv, normalizeEpgProgram } from '#jellyfin/domains/liveBroadcast';

describe('createJellyfinLiveTv & normalizeEpgProgram', () => {
  it('should compute EPG airing timing bounds and manage DVR timers and series timers', async () => {
    const startIso = '2026-06-01T12:00:00.000Z';
    const endIso = '2026-06-01T13:00:00.000Z';
    const nowMs = Date.parse('2026-06-01T12:30:00.000Z');

    const airing = normalizeEpgProgram(
      { Id: 'prog-1', Name: 'World News', ChannelId: 'ch-1', StartDate: startIso, EndDate: endIso },
      nowMs,
    );
    assert.equal(airing.durationSec, 3600);
    assert.equal(airing.isAiringNow, true);

    const state: JellyfinAdapterState = { accessToken: 'tok-tv', userId: 'u-1', currentUser: null };
    const calls: string[] = [];
    const request = createJsonHttpClient({
      origin: 'https://jf.example.invalid',
      fetchImpl: async (url) => {
        const parsed = new URL(url);
        calls.push(parsed.pathname);
        let payload: unknown = { Items: [] };
        if (parsed.pathname === '/LiveTv/Channels') {
          payload = { Items: [{ Id: 'ch-1', Name: 'News HD', Type: 'TvChannel' }] };
        } else if (parsed.pathname === '/LiveTv/Programs') {
          payload = { Items: [{ Id: 'prog-1', Name: 'World News', ChannelId: 'ch-1', StartDate: startIso, EndDate: endIso }] };
        } else if (parsed.pathname === '/LiveTv/Timers/Defaults') {
          payload = { PrePaddingSeconds: 60, PostPaddingSeconds: 120 };
        } else if (parsed.pathname === '/LiveTv/SeriesTimers') {
          payload = { Items: [{ Id: 'st-1', Name: 'Nightly News' }] };
        }
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => payload };
      },
    });

    const liveTv = createJellyfinLiveTv({ request, state, origin: 'https://jf.example.invalid' });
    const channels = await liveTv.getChannels();
    assert.equal(channels[0]?.isLive, true);

    const guide = await liveTv.getGuide({ startIso, endIso, channelIds: ['ch-1'], nowMs });
    assert.equal(guide[0]?.isAiringNow, true);
    assert.equal(guide[0]?.durationSec, 3600);

    const defaults = await liveTv.getTimerDefaults('prog-1');
    assert.equal(defaults['PrePaddingSeconds'], 60);
    await liveTv.scheduleTimer({ programId: 'prog-1', channelId: 'ch-1', name: 'News', prePaddingSeconds: 60 });
    await liveTv.cancelTimer('t-1');
    assert.equal((await liveTv.listSeriesTimers()).length, 1);
    await liveTv.scheduleSeriesTimer({ programId: 'prog-1', channelId: 'ch-1', name: 'News Series' });
    assert.deepEqual(await liveTv.cancelSeriesTimer('st-1'), { cancelled: 'st-1' });

    const stream = liveTv.getChannelStreamDescriptor('ch-1');
    assert.equal(isPlaybackSourceDescriptor(stream), true);
    assert.ok(stream.url.includes('/LiveTv/Channels/ch-1/hls/master.m3u8?api_key=tok-tv'));
  });
});
