import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { enrichJellyfinItem } from '#jellyfin/itemEnricher';

describe('enrichJellyfinItem', () => {
  it('should enrich raw Jellyfin items with Primary/Backdrop artwork URLs, episode numbering, and watched progress', () => {
    const rawItem = {
      Id: 'ep-01',
      Name: 'Golden Experience',
      Type: 'Episode',
      SeriesId: 'series-jojo',
      IndexNumber: 1,
      ParentIndexNumber: 5,
      RunTimeTicks: 14_400_000_000,
      ImageTags: { Primary: 'tag123' },
      BackdropImageTags: ['bd999'],
      UserData: { Played: false, PlayedPercentage: 42.4 },
    };

    const item = enrichJellyfinItem('https://jellyfin.home.arpa:8096', rawItem);

    assert.equal(
      item.posterUrl,
      'https://jellyfin.home.arpa:8096/Items/ep-01/Images/Primary?fillWidth=480&quality=90&tag=tag123',
    );
    assert.equal(
      item.backdropUrl,
      'https://jellyfin.home.arpa:8096/Items/ep-01/Images/Backdrop/0?fillWidth=1280&quality=88&tag=bd999',
    );
    assert.equal(item['episodeNumber'], 1);
    assert.equal(item['seasonNumber'], 5);
    assert.equal(item['progressPct'], 42);
    assert.equal(item['watched'], false);
  });

  it('should fall back to SeriesId backdrop when BackdropImageTags are absent', () => {
    const rawFallback = {
      Id: 'ep-02',
      Name: 'Next Episode',
      SeriesId: 'series-9',
    };
    const item = enrichJellyfinItem('https://jf.local', rawFallback);
    assert.equal(item.backdropUrl, 'https://jf.local/Items/series-9/Images/Backdrop/0?fillWidth=1280&quality=88');
    assert.equal(item.previewUrl, undefined);
  });

  it('should populate authenticated browser-playable H.264/AAC MP4 previewUrl when serverUrl and accessToken are present', () => {
    const item = enrichJellyfinItem('https://jf.local', { Id: 'mov-1', Name: 'Movie 1' }, 'tok-hero');
    assert.equal(
      item.previewUrl,
      'https://jf.local/Videos/mov-1/stream.mp4?Static=false&VideoCodec=h264&AudioCodec=aac&MaxHeight=720&api_key=tok-hero',
    );
    assert.ok(!item.previewUrl.includes('.mkv'));

    const rawTrailerItem = { Id: 'mov-2', Name: 'Movie 2', LocalTrailers: [{ Id: 'trl-9' }] };
    const trailerItem = enrichJellyfinItem(
      'https://jf.local',
      rawTrailerItem,
      'tok-hero',
    );
    assert.equal(
      trailerItem.previewUrl,
      'https://jf.local/Videos/trl-9/stream.mp4?Static=false&VideoCodec=h264&AudioCodec=aac&MaxHeight=720&api_key=tok-hero',
    );
  });

  it('should preserve optional seriesId, seasonId, seriesName, and seasonName on enriched episodes', () => {
    const ep = enrichJellyfinItem('https://jf.local', {
      Id: 'ep-99',
      Name: 'Finale',
      Type: 'Episode',
      SeriesId: 'series-99',
      SeasonId: 'season-3',
      SeriesName: 'Great Show',
      SeasonName: 'Season 3',
    });
    assert.equal(ep.seriesId, 'series-99');
    assert.equal(ep.seasonId, 'season-3');
    assert.equal(ep.seriesName, 'Great Show');
    assert.equal(ep.seasonName, 'Season 3');
  });
});
