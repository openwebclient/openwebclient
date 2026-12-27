import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  SbcAccountMigration,
  SbcBadge,
  SbcButton,
  SbcCatalogFilterBar,
  SbcComplianceGate,
  SbcConfirmDialog,
  SbcContentRatingBug,
  SbcEmptyState,
  SbcEndSlate,
  SbcLiveBadge,
  SbcOnboardingSplash,
  SbcPaginationBar,
  SbcPaywallPlans,
  SbcProfileCustomization,
  SbcProgressBar,
  SbcQosHud,
  SbcQrCode,
  SbcResponsiveImage,
  SbcSkipButton,
  SbcSpinner,
  SbcSubtitlePreviewer,
  SbcTrailerPreview,
  SbcDevToolsOverlay,
  buildSrcSet,
  registerAllComponents,
} from '#dist-lib/index.js';
import { mountComponent } from './helpers/domTestHarness.ts';

describe('SbcProfileCustomization', () => {
  it('should update avatar/backdrop selections, emit save, and handle two-step delete confirmation and cancellation', () => {
    const { root, dispatched } = mountComponent(SbcProfileCustomization, {
      props: {
        config: { mode: 'customize', profileId: 'p-1', profileName: '<b>Alex</b>', avatarId: 'avatar-orbit' },
      },
    });
    assert.ok(root.innerHTML.includes('&lt;b&gt;Alex&lt;/b&gt;'));

    root.querySelector('#avatar-picker')?.dispatchEvent({ type: 'sbc-avatar-select', detail: { avatarId: 'avatar-nova' } });
    root.querySelector('#backdrop-picker')?.dispatchEvent({ type: 'sbc-backdrop-select', detail: { backdropId: 'bg-aurora' } });
    root.querySelector('button[data-action="save"]')?.click();

    const saved = dispatched.find((e) => e.detail['action'] === 'save');
    assert.equal(saved?.detail['avatarId'], 'avatar-nova');
    assert.equal(saved?.detail['backdropId'], 'bg-aurora');

    root.querySelector('button[data-action="request-delete"]')?.click();
    const confirmCancel = root.querySelector('#delete-confirm');
    assert.ok(confirmCancel);
    confirmCancel.dispatchEvent({ type: 'sbc-cancel' });
    assert.equal(root.querySelector('#delete-confirm'), null);

    root.querySelector('button[data-action="request-delete"]')?.click();
    root.querySelector('#delete-confirm')?.dispatchEvent({ type: 'sbc-confirm' });
    assert.ok(dispatched.some((e) => e.detail['action'] === 'delete' && e.detail['profileId'] === 'p-1'));
  });

  it('should render welcome and downgrade modes and emit welcome-complete and downgrade-prune events', () => {
    const { el, root, dispatched } = mountComponent(SbcProfileCustomization, {
      props: { config: { mode: 'welcome', profileId: 'p-2', profileName: 'Sam' } },
    });
    root.querySelector('button[data-action="continue-welcome"]')?.click();
    assert.ok(dispatched.some((e) => e.detail['action'] === 'welcome-complete'));

    el.config = {
      mode: 'downgrade',
      maxAllowedProfiles: 1,
      profiles: [
        { id: 'p-primary', name: 'Owner', isPrimary: true },
        { id: 'p-extra', name: 'Guest' },
      ],
    };
    root.querySelector('button[data-prune="p-extra"]')?.click();
    assert.ok(dispatched.some((e) => e.detail['action'] === 'downgrade-prune' && e.detail['profileId'] === 'p-extra'));
  });
});

describe('SbcComplianceGate & SbcOnboardingSplash', () => {
  it('should emit mode-specific primary and secondary actions for tos, force-update, and session-expired', () => {
    const { el, root, dispatched } = mountComponent(SbcComplianceGate, {
      props: { config: { kind: 'tos', tosVersion: '2026-04' } },
    });
    assert.ok(root.innerHTML.includes('2026-04'));
    root.querySelector('button[data-action="primary"]')?.click();
    root.querySelector('button[data-action="secondary"]')?.click();

    el.config = { kind: 'force-update', version: '1.0.0', minVersion: '2.0.0', updateUrl: 'https://store.example' };
    assert.ok(root.innerHTML.includes('2.0.0'));
    root.querySelector('button[data-action="primary"]')?.click();
    root.querySelector('button[data-action="secondary"]')?.click();

    el.config = { kind: 'session-expired' };
    root.querySelector('button[data-action="primary"]')?.click();

    const actions = dispatched.map((e) => e.detail['action']);
    assert.deepEqual(actions, ['accept-tos', 'sign-out', 'open-update', 'exit-app', 'reauthenticate']);
  });

  it('should render splash mode via attributes and advance through onboarding steps to completion or skip', () => {
    const { el, root, dispatched } = mountComponent(SbcOnboardingSplash, {
      attrs: { mode: 'splash', 'app-name': 'OpenClient TV', status: 'Connecting...' },
    });
    assert.ok(root.innerHTML.includes('OpenClient TV'));
    assert.ok(SbcOnboardingSplash.observedAttributes.includes('mode'));

    el.setAttribute('mode', 'onboarding');
    el.steps = [
      { id: 's1', title: 'Step One', description: 'First' },
      { id: 's2', title: 'Step Two', description: 'Second' },
    ];
    root.querySelector('button[data-action="next"]')?.click();
    assert.ok(root.innerHTML.includes('Step Two'));
    root.querySelector('button[data-action="complete"]')?.click();
    root.querySelector('button[data-action="skip"]')?.click();

    assert.deepEqual(dispatched.map((e) => e.detail['action']), ['complete', 'skip']);
  });
});

describe('SbcDevToolsOverlay & SbcResponsiveImage', () => {
  it('should toggle drawer open state, render QoS and events, and emit feature flag toggle events', () => {
    const { el, root, dispatched } = mountComponent(SbcDevToolsOverlay, {
      props: {
        snapshot: {
          targetId: 'tizen',
          backendId: 'jellyfin',
          basePath: '/previews/pr-1/',
          flags: { lowMemoryMode: true },
          qos: { bitrateKbps: 4200 },
          recentEvents: [{ eventName: 'playback:play' }],
        },
      },
    });
    assert.equal(el.open, false);
    root.querySelector('button[data-action="toggle"]')?.click();
    assert.equal(el.open, true);
    assert.ok(root.innerHTML.includes('playback:play'));

    root.querySelector('button[data-flag="lowMemoryMode"]')?.click();
    const toggleEvt = dispatched.find((e) => e.type === 'sbc-devtools-toggle');
    const flagEvt = dispatched.find((e) => e.type === 'sbc-devtools-flag-toggle');
    assert.deepEqual(toggleEvt?.detail, { open: true });
    assert.deepEqual(flagEvt?.detail, { key: 'lowMemoryMode', value: false });
    el.open = false;
    assert.equal(el.open, false);
  });

  it('should build srcset with proper query separators and reveal picture markup when intersecting', () => {
    assert.equal(buildSrcSet('https://img.example/a.jpg', [320, 640], 'avif'), 'https://img.example/a.jpg?w=320&fm=avif 320w, https://img.example/a.jpg?w=640&fm=avif 640w');
    assert.equal(buildSrcSet('https://img.example/a.jpg?v=2', [320]), 'https://img.example/a.jpg?v=2&w=320 320w');
    assert.ok(SbcResponsiveImage.observedAttributes.includes('src'));

    const origIO = globalThis.IntersectionObserver;
    const observerCallbacks: Array<(entries: Array<{ isIntersecting: boolean }>) => void> = [];
    let disconnected = 0;
    class StubIntersectionObserver {
      constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
        observerCallbacks.push(cb);
      }
      observe(): void {}
      disconnect(): void {
        disconnected += 1;
      }
    }
    Reflect.set(globalThis, 'IntersectionObserver', StubIntersectionObserver);
    try {
      const { el, root } = mountComponent(SbcResponsiveImage, {
        props: { source: { src: 'https://img.example/poster.jpg', alt: 'Poster', widths: [320, 640] } },
      });
      assert.ok(root.innerHTML.includes('role="img"'));
      observerCallbacks.at(-1)?.([{ isIntersecting: true }]);
      assert.ok(root.innerHTML.includes('<picture>'));
      el.source = null;
      el.setAttribute('src', 'https://img.example/fallback.jpg');
      el.setAttribute('alt', 'Updated Poster');
      assert.ok(root.innerHTML.includes('Updated Poster'));
      el.disconnectedCallback();
      assert.ok(disconnected >= 1);
    } finally {
      Reflect.set(globalThis, 'IntersectionObserver', origIO);
    }
  });
});

describe('SbcAccountMigration, SbcTrailerPreview, SbcCatalogFilterBar & Atomic Attributes', () => {
  it('should switch between migrate, soft-register, and sso tabs and emit corresponding events', () => {
    const { el, root, dispatched } = mountComponent(SbcAccountMigration, {
      props: { legacyBrand: 'OldStream', statusMessage: 'Ready' },
    });
    assert.equal(el.mode, 'migrate');
    assert.equal(el.legacyBrand, 'OldStream');
    assert.equal(el.statusMessage, 'Ready');

    const migEmail = root.querySelector('#mig-email');
    const migPass = root.querySelector('#mig-pass');
    assert.ok(migEmail && migPass);
    migEmail.value = 'a@b.com';
    migPass.value = 'secret';
    root.querySelector('#btn-migrate')?.click();

    root.querySelector('button[data-mode="soft-register"]')?.click();
    const softEmail = root.querySelector('#soft-email');
    assert.ok(softEmail);
    softEmail.value = 'guest@b.com';
    root.querySelector('#btn-soft')?.click();
    root.querySelector('#btn-skip-soft')?.click();

    root.querySelector('button[data-mode="sso"]')?.click();
    root.querySelector('button[data-sso="apple"]')?.click();

    assert.deepEqual(
      dispatched.map((e) => e.detail['action']),
      ['migrate', 'soft-register', 'skip-guest', 'sso'],
    );
  });

  it('should toggle trailer preview playback, mute state, and clean up timers on disconnect', () => {
    const { el, root, dispatched } = mountComponent(SbcTrailerPreview, {
      props: {
        delayMs: 5,
        item: { itemId: 'm-1', title: 'Orbit', posterUrl: '/p.jpg', trailerUrl: '/t.mp4' },
      },
    });
    assert.equal(el.item?.itemId, 'm-1');
    root.querySelector('#btn-toggle')?.click();
    assert.ok(root.innerHTML.includes('<video'));
    root.querySelector('#btn-mute')?.click();
    root.querySelector('#btn-toggle')?.click();
    el.disconnectedCallback();

    assert.deepEqual(
      dispatched.map((e) => e.detail['action']),
      ['start', 'mute-toggle', 'stop'],
    );
  });

  it('should emit updated filter criteria and reset defaults in SbcCatalogFilterBar', () => {
    const { el, root, dispatched } = mountComponent(SbcCatalogFilterBar, {
      props: { genres: ['all', 'Sci-Fi', 'Drama'], filters: { audio: 'sub' } },
    });
    assert.equal(el.filters.audio, 'sub');
    const selSort = root.querySelector('#f-sort');
    assert.ok(selSort);
    selSort.value = 'newest';
    selSort.dispatchEvent({ type: 'change' });
    assert.equal(dispatched[0]?.detail['sort'], 'newest');

    root.querySelector('#btn-reset')?.click();
    assert.equal(dispatched[1]?.detail['sort'], 'popular');
    assert.equal(el.filters.audio, 'all');
  });

  it('should react to attributeChangedCallback across atomic and primitive components', () => {
    const badge = mountComponent(SbcBadge, { attrs: { label: 'HD' } });
    badge.el.setAttribute('label', '4K');
    assert.ok(badge.root.innerHTML.includes('4K'));

    const progress = mountComponent(SbcProgressBar, { attrs: { value: '10', max: '100' } });
    progress.el.setAttribute('value', '80');
    assert.ok(progress.root.innerHTML.includes('80%'));

    const spinner = mountComponent(SbcSpinner, { attrs: { label: 'Wait' } });
    spinner.el.setAttribute('label', 'Loading');
    assert.ok(spinner.root.innerHTML.includes('Loading'));

    const qr = mountComponent(SbcQrCode, { attrs: { value: 'abc' } });
    qr.el.setAttribute('value', 'xyz');
    assert.ok(qr.root.innerHTML.includes('<svg'));

    const pager = mountComponent(SbcPaginationBar, { attrs: { page: '1', 'total-pages': '3' } });
    pager.el.setAttribute('page', '2');
    assert.ok(pager.root.innerHTML.includes('3'));

    const empty = mountComponent(SbcEmptyState, { attrs: { title: 'Empty' } });
    empty.el.setAttribute('title', 'Nothing here');
    assert.ok(empty.root.innerHTML.includes('Nothing here'));

    const confirm = mountComponent(SbcConfirmDialog, { attrs: { prompt: 'Sure?' } });
    confirm.el.setAttribute('prompt', 'Delete?');
    assert.ok(confirm.root.innerHTML.includes('Delete?'));

    const btn = mountComponent(SbcButton, { attrs: { label: 'Go', variant: 'primary' } });
    btn.el.setAttribute('disabled', 'true');
    btn.el.setAttribute('label', 'Disabled');
    assert.ok(btn.root.innerHTML.includes('Disabled'));

    const rating = mountComponent(SbcContentRatingBug, { attrs: { rating: 'TV-MA', advisories: 'Language' } });
    rating.el.setAttribute('rating', 'TV-PG');
    assert.ok(rating.root.innerHTML.includes('TV-PG'));

    const live = mountComponent(SbcLiveBadge, { attrs: { 'behind-sec': '0' } });
    live.el.setAttribute('behind-sec', '42');
    live.root.querySelector('button')?.click();
    assert.ok(live.dispatched.length >= 1);

    const skip = mountComponent(SbcSkipButton, { attrs: { label: 'Skip Intro' } });
    skip.el.setAttribute('label', 'Skip Recap');
    skip.root.querySelector('button')?.click();
    assert.ok(skip.dispatched.length >= 1);

    const qos = mountComponent(SbcQosHud, { props: { metrics: { bitrateKbps: 4800, resolution: '1080p', droppedFrames: 2, bufferHealthSec: 15, playMethod: 'DirectPlay' } } });
    assert.ok(qos.root.innerHTML.includes('4800'));
    qos.el.metrics = null;

    const subPrev = mountComponent(SbcSubtitlePreviewer);
    const fontSel = subPrev.root.querySelector('select');
    if (fontSel) {
      fontSel.value = 'large';
      fontSel.dispatchEvent({ type: 'change', target: fontSel });
    }

    const endSlate = mountComponent(SbcEndSlate, {
      props: {
        config: {
          nextItem: { id: 'ep-2', title: 'Next Episode', subtitle: 'S1 E2' },
          countdownSec: 5,
          recommendations: [{ id: 'rec-1', title: 'Recommended Show' }],
        },
      },
    });
    endSlate.root.querySelector('button[data-action="play-next"]')?.click();
    endSlate.root.querySelector('button[data-action="cancel"]')?.click();
    endSlate.el.disconnectedCallback?.();

    const paywall = mountComponent(SbcPaywallPlans, {
      props: {
        plans: [
          { id: 'free', name: 'Free', priceMonthly: '$0', features: ['SD'] },
          { id: 'pro', name: 'Pro', priceMonthly: '$9.99', priceAnnual: '$99', badge: 'Popular', features: ['4K'] },
        ],
      },
    });
    paywall.root.querySelector('button[data-billing]')?.click();
    paywall.root.querySelector('button[data-plan]')?.click();
    assert.ok(paywall.dispatched.length >= 1);

    assert.deepEqual(registerAllComponents(null), []);
    const defined = new Map<string, CustomElementConstructor>();
    const firstReg = registerAllComponents({
      get: (tag: string) => defined.get(tag),
      define: (tag: string, ctor: CustomElementConstructor) => { defined.set(tag, ctor); },
    });
    assert.ok(firstReg.length >= 40);
    const secondReg = registerAllComponents({
      get: (tag: string) => defined.get(tag),
      define: (tag: string, ctor: CustomElementConstructor) => { defined.set(tag, ctor); },
    });
    assert.equal(secondReg.length, 0);
  });
});
