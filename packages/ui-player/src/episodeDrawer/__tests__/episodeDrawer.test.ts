import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SCIFI_008_SERIES_ITEM } from '@openwebclient/backend-contract/__fixtures__/anchorScifiSeries';
import { getComponentMemoryStats, resetComponentMemoryStats } from '@openwebclient/ui-kit/dom-utils';
import {
  EPISODE_DRAWER_STYLES,
  SbcEpisodeDrawer,
  renderEpisodeDrawerMarkup,
  type EpisodeDrawerItem,
  type EpisodeDrawerSeason,
} from '@openwebclient/ui-player/episodeDrawer/index';
import { MockElement, mountComponent } from '#test-harness';

function buildScifiSeasons(): EpisodeDrawerSeason[] {
  const s1Meta = SCIFI_008_SERIES_ITEM.seasons?.[0];
  const s1Num = typeof s1Meta?.seasonNumber === 'number' ? s1Meta.seasonNumber : 1;
  const s1Episodes: EpisodeDrawerItem[] = (SCIFI_008_SERIES_ITEM.episodes ?? []).map((ep, idx) => ({
    id: ep.id,
    title: ep.title,
    seasonNumber: s1Num,
    episodeNumber: typeof ep['episodeNumber'] === 'number' ? ep['episodeNumber'] : idx + 1,
    durationLabel: ep.durationLabel,
    summary: idx === 0 ? 'Federation dispatch pilot <intro>.' : undefined,
    thumbnailUrl: SCIFI_008_SERIES_ITEM.posterUrl,
    progressPercent: idx === 1 ? 45 : 0,
  }));

  return [
    { seasonNumber: s1Num, label: s1Meta?.title ?? 'Season 1', episodes: s1Episodes },
    {
      seasonNumber: 2,
      label: 'Season 2',
      episodes: [
        { id: 'scifi-008-s2e1', title: 'Orbit Breach', seasonNumber: 2, episodeNumber: 1, durationLabel: '28m' },
      ],
    },
  ];
}

function withMockDocument<T>(run: (ctx: {
  opener: MockElement;
  getOpenerFocusCalls: () => number;
  dispatchKeyDown: (ev: Record<string, unknown>) => void;
  listenerCount: () => number;
}) => T): T {
  const prevDesc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const listeners = new Map<string, Array<(e: unknown) => void>>();
  let openerFocusCalls = 0;
  const opener = new MockElement('button', { id: 'episodes-trigger' });
  Reflect.set(opener, 'focus', () => { openerFocusCalls += 1; });

  const mockDoc = {
    activeElement: opener,
    addEventListener(type: string, fn: (e: unknown) => void) {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
    removeEventListener(type: string, fn: (e: unknown) => void) {
      const list = listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
  };

  Object.defineProperty(globalThis, 'document', { value: mockDoc, configurable: true, writable: true });
  try {
    return run({
      opener,
      getOpenerFocusCalls: () => openerFocusCalls,
      dispatchKeyDown: (ev) => {
        for (const fn of [...(listeners.get('keydown') ?? [])]) fn(ev);
      },
      listenerCount: () => (listeners.get('keydown') ?? []).length,
    });
  } finally {
    if (prevDesc) Object.defineProperty(globalThis, 'document', prevDesc);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}

describe('SbcEpisodeDrawer', () => {
  it('renders scifi-008 fixture seasons, highlights active episode, switches seasons, and emits sbc-episode-select', () => {
    const seasons = buildScifiSeasons();
    const { el, root, dispatched } = mountComponent(SbcEpisodeDrawer, {
      props: {
        open: true,
        seasons,
        activeSeasonNumber: 1,
        currentEpisodeId: 'scifi-008-s1e2',
      },
    });

    const dialog = root.querySelector('[role="dialog"]');
    assert.ok(dialog);
    assert.equal(dialog.getAttribute('aria-modal'), 'true');
    assert.equal(dialog.getAttribute('aria-label'), 'Episodes');
    assert.ok(root.querySelector('[role="tablist"]'));
    assert.ok(root.querySelector('select.season-select'));
    assert.ok(root.querySelector('[role="list"]'));

    const activeBtn = root.querySelector('[aria-current="true"]');
    assert.ok(activeBtn);
    assert.equal(activeBtn.getAttribute('data-episode-id'), 'scifi-008-s1e2');
    assert.ok(root.innerHTML.includes('Rising Signal'));
    assert.ok(root.innerHTML.includes('&lt;intro&gt;'));

    const ep3Btn = root.querySelector('[data-episode-id="scifi-008-s1e3"]');
    assert.ok(ep3Btn);
    ep3Btn.click();

    assert.equal(el.currentEpisodeId, 'scifi-008-s1e3');
    const selectEv = dispatched.find((ev) => ev.type === 'sbc-episode-select');
    assert.ok(selectEv);
    assert.equal(selectEv.detail['episodeId'], 'scifi-008-s1e3');
    assert.equal(selectEv.detail['seasonNumber'], 1);
    const selectedEp = selectEv.detail['episode'];
    assert.ok(selectedEp && typeof selectedEp === 'object');
    assert.equal(Reflect.get(selectedEp, 'title'), 'Final Act');

    const season2Tab = root.querySelector('[data-season-number="2"]');
    assert.ok(season2Tab);
    season2Tab.click();

    assert.equal(el.activeSeasonNumber, 2);
    assert.ok(root.innerHTML.includes('Orbit Breach'));
    const seasonEv = dispatched.find((ev) => ev.type === 'sbc-season-change');
    assert.ok(seasonEv);
    assert.equal(seasonEv.detail['seasonNumber'], 2);

    const selectEl = root.querySelector('select.season-select');
    assert.ok(selectEl);
    selectEl.value = '1';
    selectEl.dispatchEvent({ type: 'change', target: selectEl });
    assert.equal(el.activeSeasonNumber, 1);
    assert.ok(root.innerHTML.includes('Pilot'));
  });

  it('closes on Escape, close button, and backdrop, traps modal focus, and restores opener focus', () => {
    withMockDocument(({ getOpenerFocusCalls, dispatchKeyDown, listenerCount }) => {
      const seasons = buildScifiSeasons();
      const { el, root, dispatched } = mountComponent(SbcEpisodeDrawer, {
        props: { open: true, seasons, activeSeasonNumber: 1, currentEpisodeId: 'scifi-008-s1e1' },
      });

      assert.equal(listenerCount(), 1);

      const closeBtn = root.querySelector('[data-action="close"]');
      const epBtns = root.querySelectorAll('button.episode-btn');
      assert.ok(closeBtn && epBtns.length === 3);

      let trappedTargetFocused = 0;
      const lastEp = epBtns[epBtns.length - 1];
      assert.ok(lastEp);
      Reflect.set(lastEp, 'focus', () => { trappedTargetFocused += 1; });

      let prevented = false;
      dispatchKeyDown({
        key: 'Tab',
        shiftKey: true,
        target: closeBtn,
        preventDefault: () => { prevented = true; },
        stopPropagation: () => {},
      });
      assert.equal(prevented, true);
      assert.equal(trappedTargetFocused, 1);

      dispatchKeyDown({ key: 'Escape', preventDefault: () => {}, stopPropagation: () => {} });
      assert.equal(el.open, false);
      assert.equal(root.innerHTML, '');
      assert.equal(listenerCount(), 0);
      assert.equal(getOpenerFocusCalls(), 1);
      assert.equal(dispatched.at(-1)?.type, 'sbc-drawer-close');
      assert.equal(dispatched.at(-1)?.detail['reason'], 'escape');

      el.open = true;
      assert.equal(listenerCount(), 1);
      const panel = root.querySelector('.drawer-panel');
      const backdrop = root.querySelector('.drawer-backdrop');
      assert.ok(panel && backdrop);

      backdrop.dispatchEvent({ type: 'click', target: panel });
      assert.equal(el.open, true);

      backdrop.click();
      assert.equal(el.open, false);
      assert.equal(getOpenerFocusCalls(), 2);
      assert.equal(dispatched.at(-1)?.detail['reason'], 'backdrop');

      el.open = true;
      root.querySelector('[data-action="close"]')?.click();
      assert.equal(el.open, false);
      assert.equal(getOpenerFocusCalls(), 3);
      assert.equal(dispatched.at(-1)?.detail['reason'], 'button');
    });
  });

  it('renders loading, empty, and error states with safe escaping and token CSS', () => {
    const { el, root } = mountComponent(SbcEpisodeDrawer, {
      props: { drawerState: { open: true, loading: true, seasons: [], activeSeasonNumber: 1, currentEpisodeId: null, errorMessage: null } },
    });

    assert.ok(root.querySelector('[aria-busy="true"]'));
    assert.ok(root.innerHTML.includes('Loading episodes'));

    el.drawerState = { loading: false, errorMessage: 'Upstream <503> failed' };
    const alert = root.querySelector('[role="alert"]');
    assert.ok(alert);
    assert.ok(root.innerHTML.includes('Upstream &lt;503&gt; failed'));

    el.drawerState = { errorMessage: null, seasons: [] };
    assert.ok(root.innerHTML.includes('No episodes available'));

    assert.equal(renderEpisodeDrawerMarkup({ open: false, seasons: [], activeSeasonNumber: 1, currentEpisodeId: null, loading: false, errorMessage: null }), '');
    assert.ok(EPISODE_DRAWER_STYLES.includes('--sbc-'));
    assert.ok(EPISODE_DRAWER_STYLES.includes('prefers-reduced-motion'));
  });

  it('cleans up document listeners, shadow DOM, and residency counters on disconnectedCallback', () => {
    resetComponentMemoryStats();
    withMockDocument(({ getOpenerFocusCalls, listenerCount }) => {
      const { el, root } = mountComponent(SbcEpisodeDrawer, {
        props: { open: true, seasons: buildScifiSeasons(), currentEpisodeId: 'scifi-008-s1e1' },
      });

      assert.equal(getComponentMemoryStats().mountedCount, 1);
      assert.equal(listenerCount(), 1);
      assert.ok(root.innerHTML.length > 0);

      el.disconnectedCallback();
      assert.equal(listenerCount(), 0);
      assert.equal(root.innerHTML, '');
      assert.equal(getComponentMemoryStats().mountedCount, 0);
      assert.equal(getOpenerFocusCalls(), 0);
    });
  });
});
