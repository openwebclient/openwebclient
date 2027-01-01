import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JELLYFIN_CAPABILITIES, STREAMING_OTT_CAPABILITIES } from '@openwebclient/backend-contract/providerCapabilities';
import { createInMemoryBackendAdapter } from '#mock/inMemory/index';
import { OPEN_REFERENCE_STREAM_CATALOG } from '#mock/streamCatalog';

describe('createInMemoryBackendAdapter', () => {
  it('should expose distinct libraries, rails, and playback formats for Jellyfin vs OTT flavors', async () => {
    const jf = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    const ott = createInMemoryBackendAdapter({ flavor: 'streaming-ott' });
    assert.equal(jf.capabilities, JELLYFIN_CAPABILITIES);
    assert.equal(ott.capabilities, STREAMING_OTT_CAPABILITIES);

    const jfLibs = await jf.catalog.getLibraries();
    const ottLibs = await ott.catalog.getLibraries();
    assert.ok(jfLibs.some((l) => l.kind === 'livetv'));
    assert.ok(ottLibs.some((l) => l.id === 'all'));

    const feed = await jf.catalog.getHomeFeed();
    assert.ok(feed.rails.length >= 9);
    assert.ok(feed.continueWatching.length >= 8);

    const movies = await jf.catalog.browse({ libraryId: 'lib-movies' });
    assert.ok(movies.items.length >= 12);

    const sintelPb = await jf.playback.resolvePlaybackInfo('feature-001');
    assert.equal(sintelPb.streamUrl, OPEN_REFERENCE_STREAM_CATALOG.sintel.url);
    assert.equal(sintelPb.sampleSubtitlesVtt, undefined);

    const jfLowMem = await jf.playback.resolvePlaybackInfo('feature-001', { lowMemoryMode: true });
    assert.equal(jfLowMem.playMethod, 'Transcode');

    const ottPlay = await ott.playback.resolvePlaybackInfo('feature-001');
    assert.equal(ottPlay.adBreaks.length, 1);

    const archivalPlay = await jf.playback.resolvePlaybackInfo('doc-004');
    assert.ok(archivalPlay.sampleSubtitlesVtt?.includes('WEBVTT'));

    const livePlay = await jf.playback.resolvePlaybackInfo('ch-101');
    assert.deepEqual(livePlay.subtitleTracks, ['off']);
    assert.equal(livePlay.sampleSubtitlesVtt, undefined);

    const ep2Pb = await jf.playback.resolvePlaybackInfo('ep-202');
    assert.equal(ep2Pb.streamUrl, OPEN_REFERENCE_STREAM_CATALOG.supermanMechanicalMonsters.url);
    assert.ok(ep2Pb.sampleSubtitlesVtt?.includes('00:08:00.000'));
  });
});
