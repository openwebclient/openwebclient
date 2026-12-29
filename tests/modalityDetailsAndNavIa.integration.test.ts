import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  bindInputModalityDom,
  createEventBus,
  createInputManager,
  SbcBookReader,
  SbcContentDetails,
  SbcSideNav,
} from '../src/index.ts';
import { mountComponent } from './helpers/domTestHarness.ts';

describe('Wave 2 Slice 2: Modality FSM (#64), Details Pages (#65), and Top-Nav IA (#66)', () => {
  it('switches modality deterministically between keyboard/spatial and pointer via bindInputModalityDom (#64)', () => {
    const eventBus = createEventBus();
    const inputManager = createInputManager({ eventBus });
    const listeners = new Map<string, Set<EventListener>>();
    const dataset: Record<string, string | undefined> = {};

    const fakeDoc = {
      documentElement: { dataset },
      addEventListener(type: string, fn: (ev: Event) => void) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener(type: string, fn: (ev: Event) => void) {
        listeners.get(type)?.delete(fn);
      },
    };

    const unbind = bindInputModalityDom({ targetDocument: fakeDoc, inputManager, eventBus });
    assert.equal(dataset['inputModality'], 'pointer');

    inputManager.handleKeyEvent({ key: 'ArrowRight' });
    assert.equal(inputManager.getMode(), 'spatial');
    assert.equal(dataset['inputModality'], 'spatial');

    const makePointerEv = (mx: number, my: number, cx: number, cy: number): Event =>
      Object.assign(new Event('pointermove'), { movementX: mx, movementY: my, clientX: cx, clientY: cy });

    for (const fn of listeners.get('pointermove') ?? []) fn(makePointerEv(0, 0, 10, 10));
    assert.equal(inputManager.getMode(), 'spatial', '0-delta synthetic pointermove must not exit spatial mode');

    for (const fn of listeners.get('pointermove') ?? []) fn(makePointerEv(4, 2, 14, 12));
    assert.equal(inputManager.getMode(), 'pointer');
    assert.equal(dataset['inputModality'], 'pointer');

    unbind();
  });

  it('supports bidirectional stage<->toolbar LRUD and RTL page turning inside <sbc-book-reader> (#64)', () => {
    const mounted = mountComponent(SbcBookReader);
    const reader = mounted.el;
    reader.bookState = {
      title: 'Hajime Manga Vol. 1',
      format: 'cbz',
      readingDirection: 'rtl',
      currentPage: 0,
      pages: [
        { index: 0, text: 'Page 1' },
        { index: 1, text: 'Page 2' },
        { index: 2, text: 'Page 3' },
      ],
    };

    const root = reader.shadowRoot!;
    const stage = root.querySelector('[data-reader-stage="true"]') as HTMLElement;
    const firstToolbarBtn = root.querySelector('button[data-action="back"]') as HTMLElement;
    assert.ok(stage && firstToolbarBtn);

    let stopped = false;
    let focusedToolbar = false;
    firstToolbarBtn.focus = () => { focusedToolbar = true; };
    Object.defineProperty(root, 'activeElement', { value: stage, configurable: true });

    const upEv = Object.assign(new Event('keydown'), { key: 'ArrowUp', preventDefault() {}, stopPropagation() { stopped = true; } });
    reader.dispatchEvent(upEv);
    assert.equal(stopped, true, 'ArrowUp on reading stage must stopPropagation so global spatialNav does not hijack focus');
    assert.equal(focusedToolbar, true, 'ArrowUp on reading stage must move focus to first enabled toolbar control');

    const leftEv = Object.assign(new Event('keydown'), { key: 'ArrowLeft', preventDefault() {}, stopPropagation() {} });
    reader.dispatchEvent(leftEv);
    assert.equal(reader.bookState.currentPage, 1, 'RTL ArrowLeft on stage must advance to next page');
  });

  it('renders dedicated movie, series, live, and titled collection details with clickable breadcrumbs (#65)', () => {
    const mounted = mountComponent(SbcContentDetails);
    const details = mounted.el;
    const events: Array<{ type: string; detail: unknown }> = [];
    details.addEventListener('sbc-navigate', (e) => events.push({ type: e.type, detail: (e as CustomEvent).detail }));
    details.addEventListener('sbc-select-item', (e) => events.push({ type: e.type, detail: (e as CustomEvent).detail }));

    details.item = {
      id: 'lib-movies',
      title: 'Movies Collection',
      contentKind: 'collection',
      synopsis: 'All curated open-source feature films.',
      breadcrumbs: [
        { label: 'Home', path: '/' },
        { label: 'Browse Catalog', path: '/browse' },
        { label: 'Movies Collection' },
      ],
      collectionItems: [
        { id: 'feature-001', title: 'Sintel', kind: 'MOVIE', year: 2010, durationLabel: '15m' },
        { id: 'scifi-007', title: 'Tears of Steel', kind: 'MOVIE', year: 2012, durationLabel: '12m' },
      ],
    };

    const html = details.shadowRoot!.innerHTML;
    assert.ok(html.includes('2 TITLES AVAILABLE'));
    assert.ok(html.includes('data-content-kind="collection"'));

    const homeCrumb = details.shadowRoot!.querySelector('button[data-crumb-path="/"]') as HTMLElement | null;
    homeCrumb?.click();
    assert.ok(events.some((e) => e.type === 'sbc-navigate' && (e.detail as { path?: string }).path === '/'));

    const cardBtn = details.shadowRoot!.querySelector('button[data-collection-item="scifi-007"]') as HTMLElement | null;
    cardBtn?.click();
    assert.ok(events.some((e) => e.type === 'sbc-select-item' && (e.detail as { id?: string }).id === 'scifi-007'));
  });

  it('exposes clickable Home logo, More overflow, consolidated Lab menu, and Profile button on <sbc-side-nav> (#66)', () => {
    const mounted = mountComponent(SbcSideNav);
    const nav = mounted.el;
    nav.layout = 'top-bar';
    nav.items = [
      { path: '/', label: 'Home' },
      { path: '/browse', label: 'Browse' },
      { path: '/live-tv', label: 'Live TV' },
      { path: '/books', label: 'Comics' },
      { path: '/watchlist', label: 'My List' },
      { path: '/settings', label: 'Settings' },
    ];
    nav.utilityState = { enabled: true, themeMode: 'dark', inspectorOpen: false, devToolsOpen: false };
    nav.profile = { label: 'Alex Rivera', initials: 'AR', path: '/profiles' };

    const navEvents: string[] = [];
    const utilEvents: string[] = [];
    nav.addEventListener('sbc-navigate', (e) => navEvents.push((e as CustomEvent<{ path: string }>).detail.path));
    nav.addEventListener('sbc-nav-utility', (e) => utilEvents.push((e as CustomEvent<{ action: string }>).detail.action));

    (nav.shadowRoot!.querySelector('[data-brand-home="true"]') as HTMLElement).click();
    assert.deepEqual(navEvents, ['/']);

    (nav.shadowRoot!.querySelector('[data-profile-path="/profiles"]') as HTMLElement).click();
    assert.deepEqual(navEvents, ['/', '/profiles']);

    (nav.shadowRoot!.querySelector('[data-utility-toggle="true"]') as HTMLElement).click();
    (nav.shadowRoot!.querySelector('[data-utility-action="toggle-devtools"]') as HTMLElement).click();
    assert.deepEqual(utilEvents, ['toggle-devtools']);

    // Repeated identical state & activePath transitions must preserve button DOM nodes (0 hover flash / click drop)
    const liveBtnBefore = nav.shadowRoot!.querySelector('button[data-path="/live-tv"]');
    assert.ok(liveBtnBefore);
    nav.utilityState = { enabled: true, themeMode: 'dark', inspectorOpen: false, devToolsOpen: false };
    nav.profile = { label: 'Alex Rivera', initials: 'AR', path: '/profiles' };
    nav.activePath = '/live-tv';
    const liveBtnAfter = nav.shadowRoot!.querySelector('button[data-path="/live-tv"]');
    assert.equal(liveBtnAfter, liveBtnBefore, 'SbcSideNav must patch activePath in place without recreating nav buttons');
    assert.equal(liveBtnAfter?.getAttribute('aria-current'), 'page');
  });
});
