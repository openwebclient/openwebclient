import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderBreadcrumbsHtml, renderCollectionGridHtml, renderDetailsBodySections } from '../contentDetailsSections.ts';

describe('discovery/helpers/contentDetailsSections', () => {
  it('renders breadcrumbs, collection grids, live schedules, seasons, and episodes', () => {
    const crumbs = renderBreadcrumbsHtml([{ label: 'Home', path: '/' }, { label: 'Series' }]);
    assert.ok(crumbs.includes('data-crumb-path="/"'));
    assert.ok(crumbs.includes('aria-current="page"'));

    const grid = renderCollectionGridHtml([{ id: 'm1', title: 'Part 1', kind: 'MOVIE', year: 2025 }]);
    assert.ok(grid.includes('data-collection-item="m1"'));

    const sections = renderDetailsBodySections(
      'series',
      { activeSeasonId: 's1' },
      [{ id: 's1', title: 'Season 1' }],
      [{ id: 'e1', title: 'Pilot', episodeNumber: 1, progressPct: 50 }],
      [],
      [],
    );
    assert.equal(sections.length, 2);
    assert.ok(sections[0]?.includes('aria-selected="true"'));
    assert.ok(sections[1]?.includes('E01'));
  });
});
