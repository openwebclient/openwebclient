import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcContentDetails } from '../SbcContentDetails.ts';
import { mountComponent } from '#test-harness';

describe('SbcContentDetails', () => {
  const sampleItem = {
    id: 'show-1',
    title: 'Orbital Dynamics',
    rating: 'PG',
    year: 2026,
    synopsis: 'Reference documentary.',
    episodes: [{ id: 'ep-1', title: 'Episode 1', durationLabel: '24m' }],
  };

  it('emits sbc-details-action and sbc-select-episode, toggles watchlist label, and renders season tab ARIA roles', () => {
    const { el, root, dispatched } = mountComponent(SbcContentDetails, {
      props: { item: { ...sampleItem, inWatchlist: false, activeSeasonId: 'sn-1', seasons: [{ id: 'sn-1', title: 'S1' }] } },
    });

    assert.match(root.innerHTML, /role="tab" aria-selected="true"/);
    assert.ok(root.innerHTML.includes('Add to List'));

    el.item = { ...sampleItem, inWatchlist: true, episodes: sampleItem.episodes };
    assert.ok(root.innerHTML.includes('Remove from List'));

    root.querySelector('button[data-action="download"]')?.click();
    root.querySelector('button[data-episode="ep-1"]')?.click();

    assert.equal(dispatched[0]?.type, 'sbc-details-action');
    assert.equal(dispatched[0]?.detail['action'], 'download');
    assert.equal(dispatched[1]?.type, 'sbc-select-episode');
    const epDetail = dispatched[1]?.detail['episode'];
    assert.ok(epDetail && typeof epDetail === 'object' && 'id' in epDetail);
    assert.equal(epDetail['id'], 'ep-1');
    el.disconnectedCallback();
  });

  it('renders audio details and emits the play action with the original audio item', () => {
    const audioItem = {
      id: 'concert-01',
      title: 'Retrovision — Pour Quoi Royale',
      kind: 'AUDIO',
      libraryId: 'lib-music',
      durationLabel: '4m',
    };
    const { el, root, dispatched } = mountComponent(SbcContentDetails, {
      props: { item: audioItem },
    });

    assert.match(root.innerHTML, /data-content-kind="audio"/);
    assert.ok(root.innerHTML.includes('MUSIC TRACK'));
    assert.ok(root.innerHTML.includes('Play Track'));

    root.querySelector('button.primary[data-action="play"]')?.click();

    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0]?.type, 'sbc-details-action');
    assert.equal(dispatched[0]?.detail['action'], 'play');
    assert.equal(dispatched[0]?.detail['item'], audioItem);
    el.disconnectedCallback();
  });

  it('renders busy action state with guarded activation and updates seasons in place', () => {
    const seasonsItem = {
      ...sampleItem,
      seasons: [
        { id: 's1', title: 'Season 1' },
        { id: 's2', title: 'Season 2' },
      ],
      activeSeasonId: 's1',
      episodes: [
        { id: 'ep-1', seasonId: 's1', title: 'Episode 1', durationLabel: '24m' },
        { id: 'ep-2', seasonId: 's2', title: 'Episode 2', durationLabel: '24m' },
      ],
    };
    const { el, root, dispatched } = mountComponent(SbcContentDetails, {
      props: { item: seasonsItem },
    });

    el.busyAction = 'download';
    assert.match(root.innerHTML, /data-action="download"[^>]*aria-busy="true"/);
    assert.match(root.innerHTML, /Downloading…/);
    root.querySelector('button[data-action="download"]')?.click();
    assert.equal(dispatched.length, 0, 'busy action buttons must guard activation');

    el.busyEpisodeId = 'ep-1';
    assert.match(root.innerHTML, /data-episode="ep-1"[^>]*aria-busy="true"/);
    root.querySelector('button[data-episode="ep-1"]')?.click();
    assert.equal(dispatched.length, 0, 'busy episode buttons must guard activation');

    el.busyAction = null;
    el.busyEpisodeId = null;
    assert.equal(el.selectSeason('missing'), false);
    assert.equal(el.selectSeason('s2'), true);
    const s1 = root.querySelector('button[data-season="s1"]');
    const s2 = root.querySelector('button[data-season="s2"]');
    assert.equal(s1?.getAttribute('aria-selected'), 'false');
    assert.equal(s2?.getAttribute('aria-selected'), 'true');
    assert.equal(s2?.classList.contains('season-active'), true);

    el.item = {
      ...seasonsItem,
      featuredEpisode: { id: 'ep-2', seasonId: 's2', seasonNumber: 2, episodeNumber: 1, title: 'Next Episode', progressPct: 45 },
    };
    assert.ok(root.innerHTML.includes('Continue Watching'));
    assert.ok(root.innerHTML.includes('Resume Episode'));
    root.querySelector('button[data-featured-episode="ep-2"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-select-episode');
    const featuredDetail = dispatched[0]?.detail['episode'];
    assert.ok(featuredDetail && typeof featuredDetail === 'object' && 'id' in featuredDetail);
    assert.equal(featuredDetail['id'], 'ep-2');
    assert.equal(s1?.classList.contains('season-active'), false);
    el.disconnectedCallback();
  });
});
