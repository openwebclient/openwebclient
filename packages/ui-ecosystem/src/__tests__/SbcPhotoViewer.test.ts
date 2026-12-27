import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcPhotoViewer } from '@openwebclient/ui-ecosystem/SbcPhotoViewer';
import { mountComponent } from '#test-harness';

describe('SbcPhotoViewer', () => {
  it('renders empty state, EXIF metadata, navigation, and slideshow toggles', () => {
    const { el, root, dispatched } = mountComponent(SbcPhotoViewer);
    assert.ok(root.innerHTML.includes('No photos available'));

    el.photos = [
      { id: 'p1', title: 'Alps', url: 'https://cdn.example.com/1.jpg', camera: 'Sony A7', resolution: '4K', takenAt: '2026-01-01' },
      { id: 'p2', title: 'Coast', url: 'https://cdn.example.com/2.jpg' },
    ];
    assert.ok(root.innerHTML.includes('Sony A7 · 4K · 2026-01-01'));

    root.querySelector('button[data-action="next"]')?.click();
    assert.ok(dispatched.some((e) => e.detail['action'] === 'navigate' && e.detail['index'] === 1));

    root.querySelector('button[data-action="slideshow"]')?.click();
    root.querySelector('button[data-action="slideshow"]')?.click();
    assert.ok(dispatched.some((e) => e.detail['action'] === 'slideshow' && e.detail['active'] === false));
    el.disconnectedCallback();
  });
});
