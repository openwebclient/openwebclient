import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderCarouselCardHtml } from '../carouselCardMarkup.ts';

describe('discovery/helpers/carouselCardMarkup', () => {
  it('renders 16:9 card markup with sanitized poster URL, progress bar, and live badge', () => {
    const html = renderCarouselCardHtml({
      id: 'c-1',
      title: 'Live Channel',
      kind: 'LIVE',
      durationLabel: 'LIVE',
      posterUrl: 'https://cdn.example/live.jpg',
      progressPct: 75,
      year: 2026,
    });
    assert.ok(html.includes('background-image: url(\'https://cdn.example/live.jpg\')'));
    assert.ok(html.includes('class="dur live"'));
    assert.ok(html.includes('width:75%'));
    assert.ok(html.includes('2026'));
  });
});
