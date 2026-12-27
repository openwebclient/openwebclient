import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSrcSet, SbcResponsiveImage } from '../SbcResponsiveImage.ts';
import { mountComponent } from '#test-harness';

describe('SbcResponsiveImage', () => {
  it('builds srcset variants and renders picture sources when visible', () => {
    assert.equal(buildSrcSet('/img.jpg', [320, 640], 'avif'), '/img.jpg?w=320&fm=avif 320w, /img.jpg?w=640&fm=avif 640w');

    const { el, root } = mountComponent(SbcResponsiveImage, {
      attrs: { src: 'https://cdn.example/poster.jpg', alt: 'Poster' },
    });

    assert.ok(root.innerHTML.includes('<picture>'));
    assert.ok(root.innerHTML.includes('image/avif'));
    assert.ok(root.innerHTML.includes('alt="Poster"'));
    el.disconnectedCallback();
  });
});
