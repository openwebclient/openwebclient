import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInMemoryBackendAdapter } from '#contract/inMemory/index';
import { OPEN_REFERENCE_STREAM_CATALOG } from '#contract/streamCatalog';

const SCIFI_008_TITLE = 'Angel One — Deep Space Federation Dispatch';

describe('explicit series episode fixtures', () => {
  it('should expose scifi-008 season/episode metadata and resolve every episode for details and playback', async () => {
    const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });

    const seasons = await backend.catalog.getSeasons('scifi-008');
    assert.deepEqual(seasons, [{ id: 's1', title: 'Season 1', seasonNumber: 1 }]);

    const episodes = await backend.catalog.getEpisodes('scifi-008');
    assert.equal(episodes.length, 3);

    const expected = [
      { id: 'scifi-008-s1e1', title: 'Pilot', durationSec: 1440, durationLabel: '24m' },
      { id: 'scifi-008-s1e2', title: 'Rising Signal', durationSec: 1440, durationLabel: '24m' },
      { id: 'scifi-008-s1e3', title: 'Final Act', durationSec: 1560, durationLabel: '26m' },
    ] as const;

    for (const [index, entry] of expected.entries()) {
      const episode = episodes[index];
      assert.ok(episode);
      assert.equal(episode.id, entry.id);
      assert.equal(episode.seasonId, 's1');
      assert.equal(episode['episodeNumber'], index + 1);
      assert.equal(episode.title, entry.title);
      assert.equal(episode.durationSec, entry.durationSec);
      assert.equal(episode.durationLabel, entry.durationLabel);
      assert.equal(episode['streamUrl'], OPEN_REFERENCE_STREAM_CATALOG.angelOne.url);
      assert.equal(episode['streamFormat'], OPEN_REFERENCE_STREAM_CATALOG.angelOne.format);

      const details = await backend.catalog.getItemDetails(entry.id);
      assert.ok(details);
      assert.equal(details.id, entry.id);
      assert.equal(details.title, `${SCIFI_008_TITLE} — ${entry.title}`);
      assert.equal(details.durationSec, entry.durationSec);
      assert.equal(details.durationLabel, entry.durationLabel);
      assert.equal(details['seasonId'], 's1');
      assert.equal(details['episodeNumber'], index + 1);
      assert.equal(details.streamUrl, OPEN_REFERENCE_STREAM_CATALOG.angelOne.url);
      assert.equal(details.streamFormat, OPEN_REFERENCE_STREAM_CATALOG.angelOne.format);

      const playback = await backend.playback.resolvePlaybackInfo(entry.id);
      assert.equal(playback.itemId, entry.id);
      assert.equal(playback.streamUrl, OPEN_REFERENCE_STREAM_CATALOG.angelOne.url);
      assert.equal(playback.format, OPEN_REFERENCE_STREAM_CATALOG.angelOne.format);
      assert.equal(playback.playMethod, 'DirectPlay');
      assert.deepEqual(playback.subtitleTracks, ['off', 'en']);
    }
  });

  it('should continue resolving existing series-002 explicit episodes and their stream metadata', async () => {
    const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });

    const seasons = await backend.catalog.getSeasons('series-002');
    assert.deepEqual(seasons, [{ id: 's-201', title: 'Golden Age Shorts (1941–1942)', seasonNumber: 1 }]);

    const episodes = await backend.catalog.getEpisodes('series-002');
    assert.equal(episodes.length, 4);
    assert.deepEqual(
      episodes.map((episode) => episode.id),
      ['ep-201', 'ep-202', 'ep-203', 'ep-204'],
    );

    const streamUrls = [
      OPEN_REFERENCE_STREAM_CATALOG.superman1941.url,
      OPEN_REFERENCE_STREAM_CATALOG.supermanMechanicalMonsters.url,
      OPEN_REFERENCE_STREAM_CATALOG.supermanBillionDollarLimited.url,
      OPEN_REFERENCE_STREAM_CATALOG.supermanElectricEarthquake.url,
    ];

    for (const [index, episode] of episodes.entries()) {
      assert.equal(episode.seasonId, 's-201');
      assert.equal(episode['streamFormat'], 'direct');
      assert.equal(episode['streamUrl'], streamUrls[index]);

      const details = await backend.catalog.getItemDetails(episode.id);
      assert.ok(details);
      assert.equal(details.id, episode.id);
      assert.equal(details.title, `Fleischer Classics: Man of Tomorrow (1941) — ${episode.title}`);
      assert.equal(details['seasonId'], 's-201');
      assert.equal(details.streamUrl, streamUrls[index]);
      assert.equal(details.streamFormat, 'direct');

      const playback = await backend.playback.resolvePlaybackInfo(episode.id);
      assert.equal(playback.itemId, episode.id);
      assert.equal(playback.streamUrl, streamUrls[index]);
      assert.equal(playback.format, 'direct');
    }
  });
});
