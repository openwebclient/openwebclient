import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildCinemaArtworkDataUri,
  type CinemaArtworkScene,
} from '#contract/seedArtwork';

describe('buildCinemaArtworkDataUri', () => {
  it('should generate offline-safe SVG data URIs for every cinema artwork scene', () => {
    const scenes: CinemaArtworkScene[] = [
      'sintel',
      'fleischer',
      'synthwave',
      'boxing',
      'sparring',
      'grappling',
      'cyberpunk',
      'space',
      'clockwork',
      'forest',
      'optics',
      'live',
    ];
    for (const scene of scenes) {
      const uri = buildCinemaArtworkDataUri(scene);
      assert.ok(uri.startsWith('data:image/svg+xml;charset=UTF-8,'));
      assert.ok(decodeURIComponent(uri).includes('viewBox="0 0 640 360"'));
    }
  });
});
