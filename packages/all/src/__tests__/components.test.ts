import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  PROFILE_AVATARS,
  PROFILE_BACKDROPS,
  SBC_DESIGN_TOKENS,
  SbcCarousel,
  SbcConfirmDialog,
  SbcContentDetails,
  SbcEmptyState,
  SbcRecyclerRail,
  SbcResponsiveImage,
  SbcServerSwitcher,
  SbcVideoPlayer,
  buildSrcSet,
  computeProfileDowngradePlan,
  renderDesignTokenCssBlock,
  setComponentTranslator,
  tComponent,
} from '#all/components';
import { createI18n, resetDefaultViewportReclaimer } from '#all/core';
import { applyVirtualKeyToQuery } from '@openwebclient/ui-catalog/discovery/SbcSearchView';
import {
  BaseElement,
  escapeHtml,
  getComponentMemoryStats,
  resetComponentMemoryStats,
} from '@openwebclient/ui-kit/dom-utils';
import { syncStatusAndButtons, syncTimeline } from '@openwebclient/ui-player/playerViewSync';
import { mountComponent } from '#test-harness';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGES_DIR = path.resolve(__dirname, '..', '..', '..');

async function collectComponentTsFiles(packagesRoot: string): Promise<string[]> {
  const entries = await fs.readdir(packagesRoot, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('ui-')) continue;
    const uiSrc = path.join(packagesRoot, entry.name, 'src');
    const stack: string[] = [uiSrc];
    while (stack.length > 0) {
      const cur = stack.pop();
      if (!cur) continue;
      for (const child of await fs.readdir(cur, { withFileTypes: true })) {
        if (child.name === '__tests__') continue;
        const full = path.join(cur, child.name);
        if (child.isDirectory()) stack.push(full);
        else if (child.name.endsWith('.ts')) files.push(full);
      }
    }
  }
  return files;
}

describe('components umbrella & UI invariants', () => {
  it('should abort signals, run cleanups LIFO, and pause/reset shadow media on BaseElement disconnect', () => {
    const order: string[] = [];
    let paused = false;
    let loaded = false;
    let removedAttr: string | null = null;

    class TestCleanupElement extends BaseElement {
      setup(): void {
        const sig = this.getCleanupSignal();
        sig?.addEventListener('abort', () => order.push('abort'));
        this.registerCleanup(() => order.push('first'));
        this.registerCleanup(() => order.push('second'));
      }
    }

    const fakeVideo = {
      src: 'https://cdn.example.com/stream.mpd',
      pause(): void {
        paused = true;
      },
      removeAttribute(attr: string): void {
        removedAttr = attr;
      },
      load(): void {
        loaded = true;
      },
    };

    const el = new TestCleanupElement();
    Object.defineProperty(el, 'shadowRoot', {
      configurable: true,
      value: {
        innerHTML: '<video></video>',
        querySelectorAll: () => [fakeVideo],
      },
    });

    el.setup();
    el.disconnectedCallback();

    assert.deepEqual(order, ['abort', 'second', 'first']);
    assert.equal(paused, true);
    assert.equal(removedAttr, 'src');
    assert.equal(fakeVideo.src, '');
    assert.equal(loaded, true);
    assert.equal(el.shadowRoot?.innerHTML, '');
  });

  it('should pause, clear src, destroy driver, and reset mounted state on SbcVideoPlayer disconnect', () => {
    let paused = false;
    let loaded = false;
    let driverDestroyed = false;
    let unbound = false;

    const player = new SbcVideoPlayer();
    const mockVideo = {
      src: 'https://cdn.example.com/movie.mpd',
      pause(): void {
        paused = true;
      },
      removeAttribute(): void {},
      load(): void {
        loaded = true;
      },
    };
    Reflect.set(player, '_els', { video: mockVideo });
    player._mounted = true;
    player._unbindVideo = () => {
      unbound = true;
    };
    Reflect.set(player, '_driver', {
      destroy(): void {
        driverDestroyed = true;
      },
    });

    player.disconnectedCallback();

    assert.equal(paused, true);
    assert.equal(loaded, true);
    assert.equal(mockVideo.src, '');
    assert.equal(driverDestroyed, true);
    assert.equal(unbound, true);
    assert.equal(player._driver, null);
    assert.equal(player._els, null);
    assert.equal(player._mounted, false);
  });

  it('should enforce at most one component class per file and zero vendor branding across ui-* packages', async () => {
    const files = await collectComponentTsFiles(PACKAGES_DIR);
    assert.ok(files.length >= 26, 'Expected at least 26 component source modules');

    const forbiddenVendorRegex = /\b(netflix|hulu|disney\+)\b/i;
    for (const file of files) {
      const content = await fs.readFile(file, 'utf8');
      const classMatches = content.match(/\bexport\s+class\s+Sbc[A-Za-z0-9_]+\b/g) || [];
      assert.ok(classMatches.length <= 1, `Multiple classes in ${file}`);
      assert.equal(forbiddenVendorRegex.test(content), false, `Vendor copy in ${file}`);
    }
  });

  it('should keep pure component helpers deterministic (escapeHtml, virtual keyboard, playerViewSync)', () => {
    assert.equal(escapeHtml('<script>"&"'), '&lt;script&gt;&quot;&amp;&quot;');
    assert.equal(applyVirtualKeyToQuery('AB', 'C'), 'ABC');
    assert.equal(applyVirtualKeyToQuery('ABC', 'SPACE'), 'ABC ');
    assert.equal(applyVirtualKeyToQuery('ABC', 'BACKSPACE'), 'AB');
    assert.equal(applyVirtualKeyToQuery('ABC', 'CLEAR'), '');

    const els = {
      title: { textContent: '' },
      pill: { textContent: '', className: '' },
      btnPlay: { textContent: '' },
      selRate: { value: '1' },
      btnSkip: { style: {}, textContent: '' },
      timeCurrent: { textContent: '' },
      timeDuration: { textContent: '' },
      scrubber: { max: '100', value: '0' },
    };
    Reflect.apply(syncStatusAndButtons, null, [els, {
      status: 'playing',
      item: { title: 'Test Episode' },
      playMethod: 'DirectPlay',
      playbackRate: 1.25,
    }]);
    assert.equal(els.btnPlay.textContent, 'Pause');
    assert.equal(els.title.textContent, 'Test Episode');

    Reflect.apply(syncTimeline, null, [els, { positionSec: 30, durationSec: 120 }]);
    assert.equal(els.timeCurrent.textContent, '00:30');
    assert.equal(els.timeDuration.textContent, '02:00');

    const cssVars: Record<string, string> = {};
    let quantizedValue = '0';
    const quantizedScrubber = {
      min: '0', max: '30', step: '0.5',
      get value() { return quantizedValue; },
      set value(v: string) { quantizedValue = String(Math.round(Number(v) / 0.5) * 0.5); },
      style: { setProperty: (k: string, v: string) => { cssVars[k] = v; } },
      setAttribute: () => {},
    };
    Reflect.apply(syncTimeline, null, [
      { ...els, scrubber: quantizedScrubber },
      { isLive: true, status: 'playing', positionSec: 29.9, liveEdgeSec: 30, seekableStartSec: 0 },
    ]);
    assert.equal(quantizedScrubber.step, 'any');
    assert.equal(cssVars['--progress-pct'], `${((Number(quantizedValue) / 30) * 100).toFixed(2)}%`);
  });

  it('should render season tabs, QuickConnect auth controls, and MediaSegments auto-skip on Web Components', async () => {
    const details = mountComponent(SbcContentDetails);
    details.el.item = {
      id: 'anime-1',
      title: 'Orbital Vanguard',
      posterUrl: 'https://jf.local/Items/anime-1/Images/Primary',
      seasons: [
        { id: 's1', title: 'Season 1' },
        { id: 's2', title: 'Season 2' },
      ],
      activeSeasonId: 's1',
      episodes: [
        { id: 'e1', title: 'Episode 1', episodeNumber: 1, watched: true, progressPct: 100 },
        { id: 'e2', title: 'Episode 2', episodeNumber: 2, watched: false, progressPct: 55 },
      ],
    };
    assert.ok(details.root.innerHTML.includes('Season 2'));
    assert.ok(details.root.innerHTML.includes('✓ Watched'));
    details.root.querySelector('button[data-season="s2"]')?.click();
    assert.equal(details.dispatched.at(-1)?.type, 'sbc-select-season');
    assert.equal(details.dispatched.at(-1)?.detail['seasonId'], 's2');

    const switcher = mountComponent(SbcServerSwitcher);
    switcher.el.servers = [{ id: 'jf-1', name: 'Home Anime Server', url: 'https://jf.local:8096', version: '10.10.3' }];
    switcher.el.activeServerId = 'jf-1';
    switcher.el.quickConnectState = { code: '482910', secret: 'sec-xyz' };
    assert.ok(switcher.root.innerHTML.includes('482910'));
    switcher.root.querySelector('#btn-qc-start')?.click();
    assert.equal(switcher.dispatched.at(-1)?.type, 'sbc-server-auth');
    assert.equal(switcher.dispatched.at(-1)?.detail['mode'], 'quick-connect-start');
    switcher.root.querySelector('#btn-qc-poll')?.click();
    assert.equal(switcher.dispatched.at(-1)?.detail['mode'], 'quick-connect-poll');
    assert.equal(switcher.dispatched.at(-1)?.detail['secret'], 'sec-xyz');

    const player = mountComponent(SbcVideoPlayer);
    player.el._driver = {
      async loadStream(args: { streamUrl: string }) {
        return { activeEngine: 'native-html5', streamUrl: args.streamUrl, adapter: null };
      },
      getActiveAdapter: () => null,
      getQos: () => ({
        startupTimeMs: null,
        rebufferCount: 0,
        rebufferDurationMs: 0,
        gapJumpCount: 0,
        activeEngine: 'native-html5',
      }),
      setRate: (rate: number) => rate,
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    };
    await player.el.loadMedia({
      streamUrl: 'https://cdn.example.com/anime-ep1.mp4',
      skipSegments: [{ label: 'Skip Intro', startSec: 15, endSec: 105 }],
      autoSkipIntros: false,
    });
    assert.ok(player.el._els);
    const video = player.el._els.video;
    video.currentTime = 30;
    Reflect.apply(video.dispatchEvent, video, [{ type: 'timeupdate' }]);
    assert.equal(player.el._state.activeSkipSegment?.label, 'Skip Intro');
    player.el._els.btnSkip.click();
    assert.equal(video.currentTime, 105);
    player.el.autoSkipIntros = true;
    video.currentTime = 20;
    Reflect.apply(video.dispatchEvent, video, [{ type: 'timeupdate' }]);
    assert.equal(video.currentTime, 105);
    assert.ok(player.dispatched.some((e) => e.type === 'sbc-auto-skip'));
  });

  it('should provide multi-profile assets, downgrade pruning, responsive srcset, design tokens, and live i18n wiring', () => {
    assert.ok(PROFILE_AVATARS.length >= 5);
    assert.ok(PROFILE_BACKDROPS.length >= 4);

    const downgrade = computeProfileDowngradePlan(
      [{ id: 'p-1', isPrimary: true }, { id: 'p-2' }, { id: 'p-3' }],
      1,
    );
    assert.equal(downgrade.overLimit, true);
    assert.equal(downgrade.excessCount, 2);
    assert.deepEqual(downgrade.removableIds, ['p-2', 'p-3']);

    assert.equal(
      buildSrcSet('https://cdn.example.com/poster.jpg', [320, 640], 'avif'),
      'https://cdn.example.com/poster.jpg?w=320&fm=avif 320w, https://cdn.example.com/poster.jpg?w=640&fm=avif 640w',
    );

    assert.ok(SBC_DESIGN_TOKENS.surface.includes('--sbc-surface'));
    assert.ok(renderDesignTokenCssBlock().includes('--sbc-primary'));

    const i18n = createI18n({
      locale: 'es-419',
      dictionaries: {
        'es-419': {
          'empty.title': 'Sin elementos',
          'confirm.ok': 'Confirmar',
          'confirm.cancel': 'Cancelar',
        },
      },
    });
    setComponentTranslator((k, p) => i18n.t(k, p));
    assert.equal(tComponent('empty.title', 'Nothing here yet'), 'Sin elementos');

    const empty = mountComponent(SbcEmptyState);
    assert.ok(empty.root.innerHTML.includes('Sin elementos'));
    assert.ok(empty.root.innerHTML.includes('var(--sbc-surface'));

    const dialog = mountComponent(SbcConfirmDialog);
    assert.ok(dialog.root.innerHTML.includes('Confirmar'));
    assert.ok(dialog.root.innerHTML.includes('Cancelar'));
    setComponentTranslator(null);
  });

  it('should track BaseElement mounted/unmounted residency and reclaim off-screen carousel/recycler DOM nodes cleanly', () => {
    resetComponentMemoryStats();
    resetDefaultViewportReclaimer();

    const { el, root } = mountComponent(SbcResponsiveImage, {
      props: { source: { src: 'https://cdn.example/poster.jpg', alt: 'Poster' } },
    });
    assert.ok(getComponentMemoryStats().mountedCount >= 1);
    assert.ok(root.innerHTML.includes('poster.jpg'));
    el.disconnectedCallback();
    assert.equal(getComponentMemoryStats().mountedCount, 0);
    assert.ok(getComponentMemoryStats().totalUnmounts >= 1);
    assert.equal(root.innerHTML, '');

    const items = Array.from({ length: 12 }, (_, idx) => ({ id: `m-${idx}`, title: `Title ${idx}` }));
    const carousel = mountComponent(SbcCarousel, { props: { items } });
    assert.ok(carousel.root.innerHTML.includes('Title 0'));
    carousel.el.disconnectedCallback();
    assert.equal(carousel.root.innerHTML, '');

    const recycler = mountComponent(SbcRecyclerRail, { props: { items } });
    assert.ok(recycler.root.innerHTML.includes('Mounted'));
    recycler.el.disconnectedCallback();
    assert.equal(recycler.root.innerHTML, '');
  });
});
