import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import type { StreamAdapterLike, VideoQualityLevel } from '@openwebclient/media-core/types';
import type { PlayerDriverLike } from '#player/constants';
import { applyStoredPlaybackControls } from '#player/controllers/playback/playbackPreferencesController';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import {
  DEFAULT_PLAYER_PREFERENCES,
  PLAYER_PREFERENCES_STORAGE_KEY,
  createPlayerPreferencesStore,
  getPlayerPreferences,
  updatePlayerPreferences,
} from '#player/sync/playerPreferences';
import {
  formatPlaybackSpeed,
  normalizePlaybackSpeed,
  qualityCeilingHeight,
  resolveQualityAvailability,
} from '#player/sync/playback/playbackControls';
import { MockElement, mountComponent, type DispatchedEvent } from '#test-harness';

function asMock(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

function hasEvent(dispatched: DispatchedEvent[], type: string, detail?: Record<string, unknown>): boolean {
  return dispatched.some((entry) =>
    entry.type === type && (!detail || Object.entries(detail).every(([key, value]) => entry.detail[key] === value)),
  );
}

interface FakeAdapterOptions {
  levels?: ReadonlyArray<VideoQualityLevel>;
  omitGetLevels?: boolean;
  omitSetCeiling?: boolean;
  setResult?: boolean | void;
  throws?: boolean;
}

function createAdapter(options: FakeAdapterOptions = {}): StreamAdapterLike & { ceilings: Array<number | null> } {
  const ceilings: Array<number | null> = [];
  const adapter: StreamAdapterLike & { ceilings: Array<number | null> } = {
    engine: 'shaka',
    ceilings,
    ...(options.omitGetLevels ? {} : { getQualityLevels: () => options.levels ?? [] }),
    ...(options.omitSetCeiling ? {} : {
      setQualityCeiling: (maxHeight: number | null) => {
        ceilings.push(maxHeight);
        if (options.throws) throw new Error('configure failed');
        return options.setResult ?? true;
      },
    }),
  };
  return adapter;
}

function createDriver(adapter: StreamAdapterLike | null): PlayerDriverLike & { rates: number[] } {
  const rates: number[] = [];
  return {
    rates,
    getQos: () => ({ startupTimeMs: null, rebufferCount: 0, rebufferDurationMs: 0, gapJumpCount: 0, activeEngine: 'shaka' }),
    getActiveAdapter: () => adapter,
    setRate: (rate: number) => { rates.push(rate); return rate; },
    selectAudioTrack: () => undefined,
    selectTextTrack: () => undefined,
    requestPictureInPicture: async () => false,
    loadStream: async () => ({ activeEngine: 'shaka', streamUrl: '', adapter }),
    destroy: () => undefined,
  };
}

describe('playbackControls helpers', () => {
  it('normalizes, formats, and maps playback rates and quality ceilings deterministically', () => {
    assert.equal(normalizePlaybackSpeed(1.5), 1.5);
    assert.equal(normalizePlaybackSpeed('0.75'), 0.75);
    assert.equal(normalizePlaybackSpeed(0.1), 1);
    assert.equal(normalizePlaybackSpeed(9, 2), 2);
    assert.equal(normalizePlaybackSpeed('not-a-number'), 1);
    assert.equal(formatPlaybackSpeed(1), '1x');
    assert.equal(formatPlaybackSpeed(1.25), '1.25x');
    assert.equal(qualityCeilingHeight('auto'), null);
    assert.equal(qualityCeilingHeight('720p'), 720);
    assert.equal(qualityCeilingHeight('2160p'), 2160);
  });

  it('derives available caps or plain-language reasons from adapter capabilities', () => {
    const levels = [{ height: 480 }, { height: 720, bandwidth: 2_000_000 }, { height: 1080, bandwidth: 5_000_000 }];
    const driver = createDriver(createAdapter({ levels }));
    const available = resolveQualityAvailability(driver);
    assert.equal(available.available, true);
    assert.deepEqual(available.caps, ['480p', '720p', '1080p']);
    assert.equal(available.reason, '');

    const noAdapter = resolveQualityAvailability(createDriver(null));
    assert.equal(noAdapter.available, false);
    assert.match(noAdapter.reason, /Adaptive quality is unavailable/i);

    const noLevelsApi = resolveQualityAvailability(createDriver(createAdapter({ omitGetLevels: true })));
    assert.equal(noLevelsApi.available, false);
    assert.match(noLevelsApi.reason, /does not expose video quality levels/i);

    const emptyLevels = resolveQualityAvailability(createDriver(createAdapter({ levels: [] })));
    assert.equal(emptyLevels.available, false);
    assert.match(emptyLevels.reason, /does not expose selectable quality levels/i);

    const noSetter = resolveQualityAvailability(createDriver(createAdapter({ levels, omitSetCeiling: true })));
    assert.equal(noSetter.available, false);
    assert.match(noSetter.reason, /cannot change quality while playing/i);

    const singleLevel = resolveQualityAvailability(createDriver(createAdapter({ levels: [{ height: 720 }] })));
    assert.equal(singleLevel.available, false);
    assert.match(singleLevel.reason, /Only one video quality/i);
  });
});

describe('persisted playback speed and quality controls', () => {
  it('applies persisted speed on mount, persists selector/command updates, and sanitizes invalid rates', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, playbackSpeed: 1.5, qualityCeiling: 'auto' });
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    try {
      assert.ok(el._els);
      const video = asMock(el._els.video);
      const selRate = asMock(el._els.selRate);
      assert.equal(el.playbackSpeed, 1.5);
      assert.equal(el.playbackRate, 1.5);
      assert.equal(el.playerState.playbackRate, 1.5);
      assert.equal(video.playbackRate, 1.5);
      assert.equal(selRate.value, '1.5');
      assert.match(String(Reflect.get(selRate, 'innerHTML')), /1\.5x/);

      const driver = createDriver(null);
      el._driver = driver;
      selRate.value = '2';
      selRate.dispatchEvent({ type: 'change' });
      assert.equal(getPlayerPreferences().playbackSpeed, 2);
      assert.equal(el.playerState.playbackRate, 2);
      assert.equal(video.playbackRate, 2);
      assert.deepEqual(driver.rates.at(-1), 2);
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SET_RATE, rate: 2 }));
      assert.equal(el._els.playbackStatus?.textContent, 'Speed 2x');

      assert.equal(el.setPlaybackSpeed(3), 3);
      assert.equal(el.playbackSpeed, 3);
      assert.equal(video.playbackRate, 3);
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SET_RATE, rate: 3 }));

      el.playbackSpeed = 1.25;
      assert.equal(getPlayerPreferences().playbackSpeed, 1.25);
      assert.equal(video.playbackRate, 1.25);

      selRate.value = '99';
      selRate.dispatchEvent({ type: 'change' });
      assert.equal(getPlayerPreferences().playbackSpeed, 1, 'out-of-range rates sanitize to default 1');
      assert.equal(el.playerState.playbackRate, 1);
      assert.equal(video.playbackRate, 1);
      assert.equal(selRate.value, '1');
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SET_RATE, rate: 1 }));
      assert.equal(el._els.playbackStatus?.textContent, 'Speed 1x');

      el.setPlaybackSpeed(Number.NaN);
      assert.equal(el.playerState.playbackRate, 1);
      assert.equal(writeRate(Number.NaN), 1);
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('exposes adaptive quality caps, applies Shaka ceilings dynamically, and preserves Auto overrides', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, playbackSpeed: 1, qualityCeiling: 'auto' });
    const adapter = createAdapter({ levels: [{ height: 480 }, { height: 720 }, { height: 1080 }] });
    const driver = createDriver(adapter);
    const { el, dispatched } = mountComponent(SbcVideoPlayer, { props: { _driver: driver } });
    try {
      assert.ok(el._els);
      const selQuality = asMock(el._els.selQuality);
      const markup = String(Reflect.get(selQuality, 'innerHTML'));
      assert.equal(selQuality.disabled, false);
      assert.equal(selQuality.getAttribute('aria-disabled'), 'false');
      assert.equal(selQuality.value, 'auto');
      assert.match(markup, /value="auto">Auto</);
      assert.match(markup, /value="480p">480p</);
      assert.match(markup, /value="720p">720p</);
      assert.match(markup, /value="1080p">1080p</);
      assert.equal(el.qualityCeiling, 'auto');
      assert.deepEqual(adapter.ceilings, [null], 'initial Auto preference clears any engine ceiling');
      adapter.ceilings.length = 0;

      selQuality.value = '720p';
      selQuality.dispatchEvent({ type: 'change' });
      assert.equal(getPlayerPreferences().qualityCeiling, '720p');
      assert.equal(el.qualityCeiling, '720p');
      assert.deepEqual(adapter.ceilings, [720]);
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SET_QUALITY, qualityCeiling: '720p' }));
      assert.equal(el._els.playbackStatus?.textContent, 'Quality: Up to 720p');

      selQuality.value = 'auto';
      selQuality.dispatchEvent({ type: 'change' });
      assert.equal(getPlayerPreferences().qualityCeiling, 'auto');
      assert.deepEqual(adapter.ceilings, [720, null]);
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SET_QUALITY, qualityCeiling: 'auto' }));
      assert.equal(el._els.playbackStatus?.textContent, 'Quality: Auto');

      assert.equal(el.setQualityCeiling('1080p'), '1080p');
      assert.deepEqual(adapter.ceilings, [720, null, 1080]);
      assert.equal(el.qualityCeiling, '1080p');

      assert.equal(el.setQualityCeiling('8k' as never), 'auto');
      assert.deepEqual(adapter.ceilings, [720, null, 1080, null]);
      assert.equal(getPlayerPreferences().qualityCeiling, 'auto');
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('renders disabled quality controls with plain-language reasons for native/unavailable engines', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, qualityCeiling: '720p' });
    const native = mountComponent(SbcVideoPlayer);
    try {
      assert.ok(native.el._els);
      const sel = asMock(native.el._els.selQuality);
      assert.equal(sel.disabled, true);
      assert.equal(sel.getAttribute('aria-disabled'), 'true');
      assert.equal(sel.value, '720p', 'persisted selection stays visible while disabled');
      assert.match(String(sel.getAttribute('title')), /Adaptive quality is unavailable/i);
      assert.match(String(sel.getAttribute('aria-label')), /Adaptive quality is unavailable/i);
      assert.equal(sel.getAttribute('data-quality-available'), 'false');
      assert.match(String(Reflect.get(sel, 'innerHTML')), /value="auto"/);

      sel.value = '1080p';
      sel.dispatchEvent({ type: 'change' });
      assert.equal(getPlayerPreferences().qualityCeiling, '720p', 'disabled control changes are rejected');
    } finally {
      native.el.disconnectedCallback();
    }

    const cases: Array<{ adapter: StreamAdapterLike; reason: RegExp }> = [
      { adapter: createAdapter({ levels: [] }), reason: /selectable quality levels/i },
      { adapter: createAdapter({ levels: [{ height: 480 }, { height: 720 }], omitSetCeiling: true }), reason: /cannot change quality/i },
      { adapter: createAdapter({ levels: [{ height: 720 }] }), reason: /Only one video quality/i },
    ];
    for (const entry of cases) {
      const mounted = mountComponent(SbcVideoPlayer, { props: { _driver: createDriver(entry.adapter) } });
      try {
        assert.ok(mounted.el._els);
        assert.equal(mounted.el._els.selQuality.disabled, true);
        assert.match(mounted.el._els.selQuality.title, entry.reason);
      } finally {
        mounted.el.disconnectedCallback();
      }
    }
    updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
  });

  it('follows shared preference changes from other players, reports failures politely, and cleans up subscriptions', () => {
    updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    const adapter = createAdapter({ levels: [{ height: 480 }, { height: 720 }] });
    const driver = createDriver(adapter);
    const mounted = mountComponent(SbcVideoPlayer, { props: { _driver: driver } });
    try {
      const { el, dispatched } = mounted;
      assert.ok(el._els);
      const video = asMock(el._els.video);
      const selRate = asMock(el._els.selRate);
      const selQuality = asMock(el._els.selQuality);

      updatePlayerPreferences({ playbackSpeed: 2, qualityCeiling: '480p' });
      assert.equal(video.playbackRate, 2);
      assert.equal(driver.rates.at(-1), 2);
      assert.equal(el.playerState.playbackRate, 2);
      assert.equal(selRate.value, '2');
      assert.equal(selQuality.value, '480p');
      assert.deepEqual(adapter.ceilings.at(-1), 480);
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SET_RATE, rate: 2 }));
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SET_QUALITY, qualityCeiling: '480p' }));
      assert.equal(el._els.playbackStatus?.textContent, 'Quality: Up to 480p');

      const callsBefore = adapter.ceilings.length;
      const ratesBefore = driver.rates.length;
      el.disconnectedCallback();
      updatePlayerPreferences({ playbackSpeed: 3, qualityCeiling: '720p' });
      assert.equal(video.playbackRate, 2);
      assert.equal(driver.rates.length, ratesBefore);
      assert.equal(adapter.ceilings.length, callsBefore);
      const eventsBefore = dispatched.length;
      selRate.value = '3';
      selRate.dispatchEvent({ type: 'change' });
      selQuality.value = '720p';
      selQuality.dispatchEvent({ type: 'change' });
      assert.equal(dispatched.length, eventsBefore, 'selector listeners are removed on disconnect');
    } finally {
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('re-applies persisted speed and quality after stream load and reports engine rejection', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, playbackSpeed: 1.75, qualityCeiling: '720p' });
    const adapter = createAdapter({ levels: [{ height: 480 }, { height: 720 }], setResult: false });
    const { el, dispatched } = mountComponent(SbcVideoPlayer, { props: { _driver: createDriver(adapter) } });
    try {
      assert.ok(el._els);
      const video = asMock(el._els.video);
      video.playbackRate = 1;
      el._state = { ...el._state, playbackRate: 1 };
      applyStoredPlaybackControls(el);
      assert.equal(video.playbackRate, 1.75);
      assert.equal(el.playerState.playbackRate, 1.75);
      assert.ok(adapter.ceilings.includes(720));

      el.setQualityCeiling('480p');
      assert.equal(el._els.playbackStatus?.textContent, 'Quality preference saved (480p); this stream keeps its current quality.');
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SET_QUALITY, qualityCeiling: '480p' }));
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('persists speed and quality selections through the versioned store envelope', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    };
    const store = createPlayerPreferencesStore({ storage });
    store.update({ playbackSpeed: 2.5, qualityCeiling: '1080p' });
    assert.ok(values.get(PLAYER_PREFERENCES_STORAGE_KEY)?.includes('"qualityCeiling":"1080p"'));
    assert.equal(createPlayerPreferencesStore({ storage }).get().playbackSpeed, 2.5);
    assert.equal(createPlayerPreferencesStore({ storage }).get().qualityCeiling, '1080p');
  });
});

function writeRate(rate: number): number {
  return updatePlayerPreferences({ playbackSpeed: rate }).playbackSpeed;
}
