import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSunCrestDataUri, buildSunCrestSvg, syncThemeFavicon } from '../themeFavicon.ts';

describe('themeFavicon', () => {
  it('renders transparent radiant sun-crest SVG with expected geometry and colors', () => {
    const svg = buildSunCrestSvg({
      id: 'midnight-cinema',
      accent: '#e50914',
      accentStrong: '#ff3b47',
    });

    assert.match(svg, /<circle cx="256" cy="256" r="143" \/>/);
    assert.match(svg, /stroke-width="22"/);
    assert.equal(svg.match(/transform="rotate\(/g)?.length, 8);
    assert.equal(svg.match(/A 179 179 0 0 1/g)?.length, 4);
    assert.match(svg, /stop-color="#ff3b47"/);
    assert.match(svg, /stop-color="#e50914"/);
    assert.doesNotMatch(svg, /<rect\b/);
  });

  it('encodes a valid data:image/svg+xml URI and updates the document icon link', () => {
    const attrs = new Map<string, string>();
    const fakeLink = {
      setAttribute(name: string, value: string): void {
        attrs.set(name, value);
      },
    };
    const fakeDoc = {
      querySelector(selector: string) {
        return selector === 'link[rel="icon"]' ? fakeLink : null;
      },
    };

    const result = syncThemeFavicon(
      { id: 'solar-anime', accent: '#ff6b00', accentStrong: '#ff9240' },
      fakeDoc,
    );

    const expected = buildSunCrestDataUri({
      id: 'solar-anime',
      accent: '#ff6b00',
      accentStrong: '#ff9240',
    });
    assert.equal(result, expected);
    assert.equal(attrs.get('type'), 'image/svg+xml');
    assert.equal(attrs.get('href'), expected);
  });

  it('returns null safely when document is unavailable', () => {
    assert.equal(
      syncThemeFavicon(
        { id: 'midnight-cinema', accent: '#e50914', accentStrong: '#ff3b47' },
        null,
      ),
      null,
    );
  });
});
