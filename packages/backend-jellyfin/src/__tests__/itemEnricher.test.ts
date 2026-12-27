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
  });
});
