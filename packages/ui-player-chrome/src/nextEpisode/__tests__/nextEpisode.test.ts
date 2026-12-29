import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { MockElement, MockShadowRoot, asDomDouble } from '#test-harness';

let mockAutoplayNext = true;
const autoplayListeners = new Set<(enabled: boolean) => void>();
const getAutoplayNext = (): boolean => mockAutoplayNext;
const subscribeAutoplayNext = (listener: (enabled: boolean) => void): (() => void) => {
  autoplayListeners.add(listener);
  return () => { autoplayListeners.delete(listener); };
};
const setAutoplayNextPref = (enabled: boolean): boolean => {
  mockAutoplayNext = enabled;
  autoplayListeners.forEach((listener) => { listener(enabled); });
  return enabled;
};
const autoplayPrefs = { getAutoplayNext, subscribeAutoplayNext, setAutoplayNext: setAutoplayNextPref };
import {
  bindNextEpisodeView,
  createNextEpisodeController,
  focusNextEpisodePrimaryAction,
  formatEpisodeBadge,
  formatNextEpisodeCountdown,
  renderNextEpisodeCardMarkup,
  updateNextEpisodeView,
  type NextEpisodeItem,
  type NextEpisodeTimerAdapter,
} from '../index.ts';

interface FakeTimers extends NextEpisodeTimerAdapter {
  readonly activeCount: () => number;
  advanceTicks(count?: number): void;
}

function createFakeTimers(): FakeTimers {
  let nextId = 1;
  const tasks = new Map<number, () => void>();
  return {
    startInterval(callback) {
      const id = nextId++;
      tasks.set(id, callback);
      return () => { tasks.delete(id); };
    },
    activeCount: () => tasks.size,
    advanceTicks(count = 1) {
      for (let i = 0; i < count; i += 1) {
        for (const fn of [...tasks.values()]) fn();
      }
    },
  };
}

function createInteractiveViewHost(): {
  container: MockElement;
  root: MockShadowRoot;
  getFocused: () => MockElement | null;
} {
  const root = new MockShadowRoot();
  const container = new MockElement('div');
  container._shadowRoot = root;
  let focused: MockElement | null = null;

  const originalSet = Object.getOwnPropertyDescriptor(MockShadowRoot.prototype, 'innerHTML')?.set;
  Object.defineProperty(container, 'innerHTML', {
    get: () => root.innerHTML,
    set: (html: string) => {
      originalSet?.call(root, html);
      for (const btn of root.querySelectorAll('button[data-next-episode-action]')) {
        Reflect.set(btn, 'focus', () => { focused = btn; });
      }
    },
  });

  return { container, root, getFocused: () => focused };
}

const EPISODE_2: NextEpisodeItem = {
  id: 'ep-2',
  title: 'The Second Act',
  seriesTitle: 'Open Series',
  seasonNumber: 2,
  episodeNumber: 4,
  thumbnailUrl: 'https://cdn.example.com/thumbs/ep2.jpg',
};

describe('nextEpisodeController & nextEpisodeView', () => {
  beforeEach(() => {
    mockAutoplayNext = true;
    autoplayListeners.clear();
  });

  afterEach(() => {
    mockAutoplayNext = true;
    autoplayListeners.clear();
  });

  it('starts countdown at threshold, ticks down, and emits play-next once', () => {
    const timers = createFakeTimers();
    const played: NextEpisodeItem[] = [];
    const target = new EventTarget();
    const dispatched: Array<{ item?: NextEpisodeItem }> = [];
    target.addEventListener('play-next', (ev) => {
      const detail = Reflect.get(ev, 'detail');
      dispatched.push(typeof detail === 'object' && detail !== null ? { item: Reflect.get(detail, 'item') } : {});
    });

    const ctrl = createNextEpisodeController({
      initialItem: EPISODE_2,
      thresholdSec: 5,
      timers,
      eventTarget: target,
      onPlayNext: (item) => played.push(item),
    });

    ctrl.updatePlayback({ positionSec: 90, durationSec: 100 });
    assert.equal(ctrl.getState().visible, false);
    assert.equal(timers.activeCount(), 0);

    ctrl.updatePlayback({ positionSec: 96, durationSec: 100 });
    assert.equal(ctrl.getState().visible, true);
    assert.equal(ctrl.getState().countdownSec, 4);
    assert.equal(timers.activeCount(), 1);

    timers.advanceTicks(2);
    assert.equal(ctrl.getState().countdownSec, 2);
    assert.equal(played.length, 0);

    timers.advanceTicks(2);
    assert.equal(played.length, 1);
    assert.equal(played[0]?.id, 'ep-2');
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0]?.item?.id, 'ep-2');
    assert.equal(ctrl.getState().emittedPlayNext, true);
    assert.equal(ctrl.getState().visible, false);
    assert.equal(timers.activeCount(), 0);

    // Single-emission guard blocks duplicate playNext / ended / tick calls
    assert.equal(ctrl.playNext(), false);
    ctrl.trigger('ended');
    timers.advanceTicks(3);
    assert.equal(played.length, 1);
    assert.equal(dispatched.length, 1);
    ctrl.destroy();
  });

  it('works with default global interval timers via node:test mock timers', (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    try {
      const played: NextEpisodeItem[] = [];
      const ctrl = createNextEpisodeController({
        initialItem: EPISODE_2,
        thresholdSec: 3,
        tickIntervalMs: 1000,
        onPlayNext: (item) => played.push(item),
      });

      ctrl.updatePlayback({ remainingSec: 2 });
      assert.equal(ctrl.getState().countdownSec, 2);
      t.mock.timers.tick(1000);
      assert.equal(ctrl.getState().countdownSec, 1);
      t.mock.timers.tick(1000);
      assert.equal(played.length, 1);
      assert.equal(ctrl.getState().emittedPlayNext, true);
      ctrl.destroy();
    } finally {
      t.mock.timers.reset();
    }
  });

  it('respects item startAtRemainingSec override and hides on rewind above threshold', () => {
    const timers = createFakeTimers();
    const ctrl = createNextEpisodeController({
      initialItem: { ...EPISODE_2, startAtRemainingSec: 10 },
      thresholdSec: 15,
      timers,
    });

    ctrl.updatePlayback({ remainingSec: 12 });
    assert.equal(ctrl.getState().visible, false);

    ctrl.updatePlayback({ remainingSec: 8 });
    assert.equal(ctrl.getState().visible, true);
    assert.equal(ctrl.getState().countdownSec, 8);
    assert.equal(timers.activeCount(), 1);

    ctrl.updatePlayback({ remainingSec: 25 });
    assert.equal(ctrl.getState().visible, false);
    assert.equal(ctrl.getState().cancelled, false);
    assert.equal(timers.activeCount(), 0);
    ctrl.destroy();
  });

  it('suppresses card for rest of item on cancel until replay or resetForItem', () => {
    const timers = createFakeTimers();
    const played: NextEpisodeItem[] = [];
    let cancelledCount = 0;
    let replayedCount = 0;

    const ctrl = createNextEpisodeController({
      initialItem: EPISODE_2,
      thresholdSec: 10,
      timers,
      onPlayNext: (item) => played.push(item),
      onCancel: () => { cancelledCount += 1; },
      onReplay: () => { replayedCount += 1; },
    });

    ctrl.updatePlayback({ remainingSec: 6 });
    assert.equal(ctrl.getState().visible, true);

    ctrl.cancel();
    assert.equal(cancelledCount, 1);
    assert.equal(ctrl.getState().visible, false);
    assert.equal(ctrl.getState().cancelled, true);
    assert.equal(timers.activeCount(), 0);

    ctrl.updatePlayback({ remainingSec: 2 });
    ctrl.updatePlayback({ ended: true });
    assert.equal(ctrl.getState().visible, false);
    assert.equal(played.length, 0);

    ctrl.replay();
    assert.equal(replayedCount, 1);
    assert.equal(ctrl.getState().cancelled, false);
    assert.equal(ctrl.getState().emittedPlayNext, false);

    ctrl.trigger('outro-skip');
    assert.equal(ctrl.getState().visible, true);
    assert.equal(ctrl.getState().countdownSec, 10);

    const ep3: NextEpisodeItem = { id: 'ep-3', title: 'The Third Act' };
    ctrl.resetForItem(ep3);
    assert.equal(ctrl.getState().item?.id, 'ep-3');
    assert.equal(ctrl.getState().visible, false);
    assert.equal(ctrl.getState().cancelled, false);
    assert.equal(timers.activeCount(), 0);
    ctrl.destroy();
  });

  it('stays hidden when item is null, during live playback, or during ad breaks', () => {
    const timers = createFakeTimers();
    const ctrl = createNextEpisodeController({ initialItem: null, timers });

    ctrl.updatePlayback({ remainingSec: 3, ended: true });
    assert.equal(ctrl.getState().visible, false);

    ctrl.resetForItem(EPISODE_2);
    ctrl.updatePlayback({ positionSec: 0, durationSec: 0 });
    assert.equal(ctrl.getState().visible, false);

    ctrl.updatePlayback({ remainingSec: 5, isLive: true });
    assert.equal(ctrl.getState().visible, false);

    ctrl.updatePlayback({ remainingSec: 5, isLive: false, inAdBreak: true });
    assert.equal(ctrl.getState().visible, false);

    // Resuming after ad break reveals card and starts countdown
    ctrl.updatePlayback({ remainingSec: 5, isLive: false, inAdBreak: false });
    assert.equal(ctrl.getState().visible, true);
    assert.equal(ctrl.getState().countdownSec, 5);
    assert.equal(timers.activeCount(), 1);

    // Entering an ad break hides and stops timer cleanly
    ctrl.updatePlayback({ remainingSec: 4, inAdBreak: true });
    assert.equal(ctrl.getState().visible, false);
    assert.equal(timers.activeCount(), 0);
    ctrl.destroy();
  });

  it('persists autoplayNext toggle and syncs external preference changes', () => {
    const timers = createFakeTimers();
    const ctrl = createNextEpisodeController({ initialItem: EPISODE_2, thresholdSec: 10, timers, ...autoplayPrefs });

    ctrl.setAutoplayNext(false);
    assert.equal(getAutoplayNext(), false);
    assert.equal(ctrl.getState().autoplayNext, false);

    ctrl.updatePlayback({ remainingSec: 6 });
    assert.equal(ctrl.getState().visible, true);
    assert.equal(ctrl.getState().countdownSec, 0);
    assert.equal(timers.activeCount(), 0);
    assert.equal(formatNextEpisodeCountdown(ctrl.getState()), 'Up Next');

    setAutoplayNextPref(true);
    assert.equal(ctrl.getState().autoplayNext, true);
    assert.equal(ctrl.getState().countdownSec, 10);
    assert.equal(timers.activeCount(), 1);
    assert.equal(formatNextEpisodeCountdown(ctrl.getState()), 'Starting in 10s');

    setAutoplayNextPref(false);
    assert.equal(ctrl.getState().autoplayNext, false);
    assert.equal(ctrl.getState().countdownSec, 0);
    assert.equal(timers.activeCount(), 0);
    ctrl.destroy();
  });

  it('renders sanitized markup, preserves DOM node on countdown updates, and binds buttons + LRUD', () => {
    const { container, root, getFocused } = createInteractiveViewHost();
    const events: string[] = [];
    const unbind = bindNextEpisodeView(asDomDouble<HTMLElement>(container), {
      onPlayNext: () => events.push('play-next'),
      onCancel: () => events.push('cancel'),
      onReplay: () => events.push('replay'),
    });

    const unsafeItem: NextEpisodeItem = {
      id: 'ep-x',
      title: 'Escape <script>alert(1)</script>',
      seriesTitle: 'Show & Tell',
      episodeLabel: 'Special 1',
      thumbnailUrl: 'javascript:alert(1)',
    };
    const markup = renderNextEpisodeCardMarkup({
      visible: true, cancelled: false, countdownSec: 7, emittedPlayNext: false, autoplayNext: true, item: unsafeItem,
    });
    assert.equal(markup.includes('<script>'), false);
    assert.equal(markup.includes('javascript:'), false);
    assert.ok(markup.includes('Escape &lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(markup.includes('Starting in 7s'));
    assert.equal(formatEpisodeBadge(EPISODE_2), 'S2 E4');

    const activeState = {
      visible: true, cancelled: false, countdownSec: 7, emittedPlayNext: false, autoplayNext: true, item: EPISODE_2,
    };
    updateNextEpisodeView(asDomDouble<HTMLElement>(container), activeState);
    const cardBefore = root.querySelector('[data-next-episode-card]');
    assert.equal(container.hidden, false);
    assert.equal(cardBefore?.hasAttribute('hidden'), false);
    assert.equal(root.querySelector('[data-next-episode-countdown]')?.textContent, 'Starting in 7s');
    assert.ok(root.querySelector('[data-next-episode-thumb]')?.getAttribute('style')?.includes('https://cdn.example.com/thumbs/ep2.jpg'));

    // Incremental tick update preserves existing card node
    updateNextEpisodeView(asDomDouble<HTMLElement>(container), { ...activeState, countdownSec: 6 });
    assert.equal(root.querySelector('[data-next-episode-card]'), cardBefore);
    assert.equal(root.querySelector('[data-next-episode-countdown]')?.textContent, 'Starting in 6s');

    // LRUD roving focus + button actions + Escape key
    assert.equal(focusNextEpisodePrimaryAction(asDomDouble<ParentNode>(container)), true);
    const btnPlay = root.querySelector('button[data-next-episode-action="play-next"]');
    const btnCancel = root.querySelector('button[data-next-episode-action="cancel"]');
    const btnReplay = root.querySelector('button[data-next-episode-action="replay"]');
    assert.equal(getFocused(), btnPlay);

    container.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: btnPlay ?? undefined });
    assert.equal(getFocused(), btnCancel);
    container.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: btnCancel ?? undefined });
    assert.equal(getFocused(), btnReplay);
    container.dispatchEvent({ type: 'keydown', key: 'ArrowRight', target: btnReplay ?? undefined });
    assert.equal(getFocused(), btnPlay);
    container.dispatchEvent({ type: 'keydown', key: 'End', target: btnPlay ?? undefined });
    assert.equal(getFocused(), btnReplay);
    container.dispatchEvent({ type: 'keydown', key: 'Home', target: btnReplay ?? undefined });
    assert.equal(getFocused(), btnPlay);

    container.dispatchEvent({ type: 'click', target: btnPlay ?? undefined });
    container.dispatchEvent({ type: 'click', target: btnCancel ?? undefined });
    container.dispatchEvent({ type: 'click', target: btnReplay ?? undefined });
    container.dispatchEvent({ type: 'keydown', key: 'Escape', target: btnPlay ?? undefined });
    assert.deepEqual(events, ['play-next', 'cancel', 'replay', 'cancel']);

    // Inactive state hides card, disables buttons, and blocks clicks
    updateNextEpisodeView(asDomDouble<HTMLElement>(container), { ...activeState, visible: false });
    assert.equal(container.hidden, true);
    assert.equal(cardBefore?.hasAttribute('hidden'), true);
    assert.equal(btnPlay?.disabled, true);
    container.dispatchEvent({ type: 'click', target: btnPlay ?? undefined });
    assert.equal(events.length, 4);

    unbind();
    container.dispatchEvent({ type: 'keydown', key: 'Escape', target: btnPlay ?? undefined });
    assert.equal(events.length, 4);
  });

  it('clears timers, unsubscribes preference listeners, and resets state on destroy()', () => {
    const timers = createFakeTimers();
    const ctrl = createNextEpisodeController({ initialItem: EPISODE_2, thresholdSec: 10, timers });

    ctrl.updatePlayback({ remainingSec: 5 });
    assert.equal(timers.activeCount(), 1);

    ctrl.destroy();
    assert.equal(timers.activeCount(), 0);
    assert.equal(ctrl.getState().visible, false);
    assert.equal(ctrl.getState().item, null);

    // Post-destroy calls and preference mutations are safe no-ops
    setAutoplayNextPref(false);
    ctrl.updatePlayback({ remainingSec: 2, ended: true });
    ctrl.trigger('ended');
    assert.equal(ctrl.playNext(), false);
    assert.equal(timers.activeCount(), 0);
  });
});
