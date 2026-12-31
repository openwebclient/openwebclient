import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcHero } from '../SbcHero.ts';
import { mountComponent } from '#test-harness';

describe('SbcHero', () => {
  it('emits sbc-hero-action, toggles watchlist state, and supports preview controls with teardown', () => {
    const { el, root, dispatched } = mountComponent(SbcHero, {
      props: {
        item: {
          id: 'show-1',
          title: 'Orbital Dynamics',
          rating: 'PG',
          year: 2026,
          synopsis: 'Reference documentary.',
          backdropUrl: 'https://example.invalid/backdrop.jpg',
          previewUrl: 'https://example.invalid/preview.mp4',
          inWatchlist: false,
        },
      },
    });

    assert.ok(root.innerHTML.includes('Add to List'));
    el.inWatchlist = true;
    assert.ok(root.innerHTML.includes('Remove from List'));
    assert.ok(root.innerHTML.includes('aria-pressed="true"'));

    root.querySelector('button[data-action="play"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-hero-action');
    assert.equal(dispatched[0]?.detail['action'], 'play');

    root.querySelector('button[data-preview-toggle="true"]')?.click();
    const initialVideo = root.querySelector('video.hero-video');
    assert.ok(initialVideo);
    assert.match(root.innerHTML, /data-preview-mute="true"/);

    root.querySelector('button[data-preview-mute="true"]')?.click();
    const muteBtn = root.querySelector('button[data-preview-mute="true"]');
    assert.equal(root.querySelector('video.hero-video'), initialVideo, 'in-place patch must keep <video> mounted');
    assert.equal(muteBtn?.getAttribute('aria-label'), 'Mute preview');
    assert.match(String(Reflect.get(muteBtn ?? {}, 'innerHTML') ?? ''), /<svg/);
    assert.match(String(Reflect.get(muteBtn ?? {}, 'innerHTML') ?? ''), /<span>Sound<\/span>/);

    const beforeBusy = dispatched.length;
    el.busyAction = 'play';
    const playBtn = root.querySelector('button[data-action="play"]');
    assert.equal(root.querySelector('video.hero-video'), initialVideo);
    assert.equal(playBtn?.getAttribute('aria-busy'), 'true');
    assert.match(root.innerHTML, /<svg/);
    assert.match(String(Reflect.get(playBtn?.querySelector('span') ?? {}, 'textContent') ?? ''), /Loading…/);
    playBtn?.click();
    assert.equal(dispatched.length, beforeBusy, 'busy hero action must guard duplicate activation');
    el.busyAction = 'watchlist';
    const wlBtn = root.querySelector('button[data-action="watchlist"]');
    assert.match(String(Reflect.get(wlBtn ?? {}, 'innerHTML') ?? ''), /<span>Updating…<\/span>/);
    el.busyAction = null;
    root.querySelector('button[data-action="play"]')?.click();
    assert.equal(dispatched.length, beforeBusy + 1);

    el.disconnectedCallback();
  });

  it('renders authenticated H.264/AAC MP4 previewUrl on hero video without raw .mkv', () => {
    const previewUrl = 'https://jf.local/Videos/mov-1/stream.mp4?Static=false&VideoCodec=h264&AudioCodec=aac&MaxHeight=720&api_key=tok-hero';
    const { el, root } = mountComponent(SbcHero, {
      props: {
        item: {
          id: 'mov-1',
          title: 'Hero Film',
          rating: 'PG-13',
          year: 2026,
          synopsis: 'Authenticated hero preview.',
          backdropUrl: 'https://jf.local/Items/mov-1/Images/Backdrop/0',
          previewUrl,
        },
      },
    });

    const toggleBtn = root.querySelector('button[data-preview-toggle="true"]');
    assert.ok(toggleBtn);
    toggleBtn.click();
    assert.match(root.innerHTML, /<video class="hero-video"/);
    assert.ok(root.innerHTML.includes('stream.mp4?'));
    assert.ok(root.innerHTML.includes('api_key=tok-hero'));
    assert.ok(!root.innerHTML.includes('.mkv'));
    el.disconnectedCallback();
  });
});
