import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AUTOPLAY_NEXT_STORAGE_KEY,
  DEFAULT_PLAYER_PREFERENCES,
  PLAYER_PREFERENCES_SCHEMA_VERSION,
  PLAYER_PREFERENCES_STORAGE_KEY,
  createPlayerPreferencesStore,
  getPlayerPreferences,
  sanitizePlayerPreferences,
  serializePlayerPreferences,
  updatePlayerPreferences,
  type PlayerPreferences,
  type PlayerPreferencesStorageLike,
} from '@openwebclient/ui-player/sync/playerPreferences';
import {
  createInitialPlayerViewState,
  readStoredAutoplayNext,
  writeStoredAutoplayNext,
} from '@openwebclient/ui-player/sync/playerDefaults';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

interface SeedStorage extends PlayerPreferencesStorageLike {
  values: Map<string, string>;
}

function createMemoryStorage(seed: Record<string, string> = {}): SeedStorage {
  const values = new Map(Object.entries(seed));
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: (key) => { values.delete(key); },
  };
}

function restoreGlobalLocalStorage(previous: PropertyDescriptor | undefined): void {
  if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
  else Reflect.deleteProperty(globalThis, 'localStorage');
}

describe('playerPreferences', () => {
  it('exposes explicit frozen defaults and sanitizes valid and invalid snapshots', () => {
    assert.equal(PLAYER_PREFERENCES_SCHEMA_VERSION, 1);
    assert.equal(PLAYER_PREFERENCES_STORAGE_KEY, 'sbc-player-preferences');
    assert.equal(AUTOPLAY_NEXT_STORAGE_KEY, 'sbc-player-autoplay-next');
    assert.equal(Object.isFrozen(DEFAULT_PLAYER_PREFERENCES), true);
    assert.deepEqual(DEFAULT_PLAYER_PREFERENCES, {
      subtitleLanguage: 'off',
      preferredAudioTrack: 'default',
      playbackSpeed: 1,
      autoplayNext: false,
      qualityCeiling: 'auto',
      skipMode: 'manual',
    });

    const store = createPlayerPreferencesStore({ storage: null });
    assert.deepEqual(store.get(), DEFAULT_PLAYER_PREFERENCES);

    assert.deepEqual(
      sanitizePlayerPreferences({
        subtitleLanguage: '  en-US ',
        preferredAudioTrack: 'ja-JP',
        playbackSpeed: 1.5,
        autoplayNext: true,
        qualityCeiling: '1080p',
        skipMode: 'auto',
      }),
      {
        subtitleLanguage: 'en-US',
        preferredAudioTrack: 'ja-JP',
        playbackSpeed: 1.5,
        autoplayNext: true,
        qualityCeiling: '1080p',
        skipMode: 'auto',
      },
    );
    for (const ceiling of ['auto', '480p', '720p', '1080p', '2160p'] as const) {
      assert.equal(sanitizePlayerPreferences({ qualityCeiling: ceiling }).qualityCeiling, ceiling);
    }
    assert.deepEqual(sanitizePlayerPreferences(null), DEFAULT_PLAYER_PREFERENCES);
    assert.deepEqual(sanitizePlayerPreferences({ playbackSpeed: Number.NaN }), DEFAULT_PLAYER_PREFERENCES);
    assert.deepEqual(
      sanitizePlayerPreferences({
        subtitleLanguage: '',
        preferredAudioTrack: 'x'.repeat(65),
        playbackSpeed: 9,
        autoplayNext: 'yes',
        qualityCeiling: '8k',
        skipMode: 'sometimes',
      }),
      DEFAULT_PLAYER_PREFERENCES,
    );
  });

  it('persists a schema-versioned envelope and round-trips through store instances', () => {
    const storage = createMemoryStorage();
    const first = createPlayerPreferencesStore({ storage });
    const updated = first.update({
      subtitleLanguage: 'en-US',
      preferredAudioTrack: 'ja-JP',
      playbackSpeed: 1.5,
      autoplayNext: true,
      qualityCeiling: '720p',
      skipMode: 'auto',
    });
    assert.equal(first.get(), updated);
    const stored = storage.values.get(PLAYER_PREFERENCES_STORAGE_KEY);
    assert.ok(stored?.includes(`"schemaVersion":${PLAYER_PREFERENCES_SCHEMA_VERSION}`));

    const second = createPlayerPreferencesStore({ storage });
    assert.deepEqual(second.get(), updated);
    assert.equal(second.get().qualityCeiling, '720p');

    second.update(DEFAULT_PLAYER_PREFERENCES);
    assert.deepEqual(second.get(), DEFAULT_PLAYER_PREFERENCES);
    assert.deepEqual(createPlayerPreferencesStore({ storage }).get(), DEFAULT_PLAYER_PREFERENCES);
  });

  it('falls back cleanly on corrupted JSON, invalid shapes, bad fields, and future schemas', () => {
    for (const raw of ['{not-json', '"oops"', JSON.stringify({ schemaVersion: 1, preferences: 'bad' })]) {
      const storage = createMemoryStorage({ [PLAYER_PREFERENCES_STORAGE_KEY]: raw });
      const store = createPlayerPreferencesStore({ storage });
      assert.deepEqual(store.get(), DEFAULT_PLAYER_PREFERENCES);
      assert.ok(storage.values.get(PLAYER_PREFERENCES_STORAGE_KEY)?.includes('"schemaVersion":1'));
    }

    const badFields = createMemoryStorage({
      [PLAYER_PREFERENCES_STORAGE_KEY]: JSON.stringify({
        schemaVersion: 1,
        preferences: {
          subtitleLanguage: 42,
          preferredAudioTrack: '',
          playbackSpeed: 99,
          autoplayNext: 'true',
          qualityCeiling: '8k',
          skipMode: 'bogus',
        },
      }),
    });
    assert.deepEqual(createPlayerPreferencesStore({ storage: badFields }).get(), DEFAULT_PLAYER_PREFERENCES);

    const futureRaw = JSON.stringify({ schemaVersion: 99, preferences: { subtitleLanguage: 'fr-FR' } });
    const future = createMemoryStorage({ [PLAYER_PREFERENCES_STORAGE_KEY]: futureRaw });
    assert.deepEqual(createPlayerPreferencesStore({ storage: future }).get(), DEFAULT_PLAYER_PREFERENCES);
    assert.equal(future.values.get(PLAYER_PREFERENCES_STORAGE_KEY), futureRaw);
  });

  it('survives missing, throwing, and quota-failing storage backends with in-memory state', () => {
    const memoryOnly = createPlayerPreferencesStore({ storage: null });
    memoryOnly.update({ autoplayNext: true });
    assert.equal(memoryOnly.get().autoplayNext, true);
    assert.deepEqual(createPlayerPreferencesStore({ storage: null }).get(), DEFAULT_PLAYER_PREFERENCES);

    const throwing: PlayerPreferencesStorageLike = {
      getItem() { throw new Error('SecurityError'); },
      setItem() { throw new Error('QuotaExceededError'); },
      removeItem() { throw new Error('SecurityError'); },
    };
    const broken = createPlayerPreferencesStore({ storage: throwing });
    assert.deepEqual(broken.get(), DEFAULT_PLAYER_PREFERENCES);
    broken.update({ playbackSpeed: 1.25 });
    assert.equal(broken.get().playbackSpeed, 1.25);

    const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    try {
      const globalMap = new Map<string, string>();
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
          getItem: (key: string) => globalMap.get(key) ?? null,
          setItem: (key: string, value: string) => { globalMap.set(key, value); },
          removeItem: (key: string) => { globalMap.delete(key); },
        },
      });
      const browserStore = createPlayerPreferencesStore();
      browserStore.update({ autoplayNext: true });
      assert.equal(createPlayerPreferencesStore().get().autoplayNext, true);
      assert.ok(globalMap.has(PLAYER_PREFERENCES_STORAGE_KEY));

      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        get() { throw new Error('SecurityError'); },
      });
      const ssrStore = createPlayerPreferencesStore();
      assert.deepEqual(ssrStore.get(), DEFAULT_PLAYER_PREFERENCES);
      ssrStore.update({ playbackSpeed: 1.5 });
      assert.equal(ssrStore.get().playbackSpeed, 1.5);

      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
          getItem: (key: string) => (key === AUTOPLAY_NEXT_STORAGE_KEY ? 'true' : null),
          setItem: () => { throw new Error('QuotaExceededError'); },
          removeItem: () => { throw new Error('SecurityError'); },
        },
      });
      const migratedFallback = createPlayerPreferencesStore();
      assert.equal(migratedFallback.get().autoplayNext, true);
      migratedFallback.update({ skipMode: 'auto' });
      assert.equal(migratedFallback.get().skipMode, 'auto');

      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
          getItem: (key: string) => (key === AUTOPLAY_NEXT_STORAGE_KEY ? 'true' : null),
          setItem: () => {},
          removeItem: () => { throw new Error('SecurityError'); },
        },
      });
      const removeFallback = createPlayerPreferencesStore();
      assert.equal(removeFallback.get().autoplayNext, true);
    } finally {
      restoreGlobalLocalStorage(previous);
    }
  });

  it('notifies subscribers on real changes only and supports immediate + idempotent unsubscribe', () => {
    const store = createPlayerPreferencesStore({ storage: null });
    const changes: Array<{ next: PlayerPreferences; previous: PlayerPreferences | undefined }> = [];
    const immediate: Array<PlayerPreferences | undefined> = [];
    const unsubscribe = store.subscribe((next, previous) => changes.push({ next, previous }));
    const unsubscribeImmediate = store.subscribe((_next, previous) => immediate.push(previous), { immediate: true });
    assert.equal(immediate.length, 1);
    assert.equal(immediate[0], undefined);

    const updated = store.update({ playbackSpeed: 1.5 });
    assert.equal(changes.length, 1);
    assert.equal(changes[0]?.next, updated);
    assert.equal(changes[0]?.previous, DEFAULT_PLAYER_PREFERENCES);
    assert.equal(immediate.length, 2);

    assert.equal(store.update({ playbackSpeed: 1.5 }), updated);
    const sanitizedToDefault = store.update({ playbackSpeed: 99 });
    assert.deepEqual(sanitizedToDefault, DEFAULT_PLAYER_PREFERENCES);
    assert.equal(changes.length, 2);
    assert.equal(store.update({ playbackSpeed: 99 }), sanitizedToDefault);
    assert.equal(changes.length, 2);

    unsubscribe();
    unsubscribe();
    unsubscribeImmediate();
    store.update({ autoplayNext: true });
    assert.equal(changes.length, 2);
    assert.equal(immediate.length, 3);
  });

  it('migrates v0 envelopes and legacy autoplay-next storage while honoring envelope precedence', () => {
    const legacyStorage = createMemoryStorage({ [AUTOPLAY_NEXT_STORAGE_KEY]: 'true' });
    const legacyStore = createPlayerPreferencesStore({ storage: legacyStorage });
    assert.equal(legacyStore.get().autoplayNext, true);
    assert.ok(legacyStorage.values.has(PLAYER_PREFERENCES_STORAGE_KEY));
    assert.equal(legacyStorage.values.has(AUTOPLAY_NEXT_STORAGE_KEY), false);
    assert.equal(createPlayerPreferencesStore({ storage: legacyStorage }).get().autoplayNext, true);

    const v0 = createMemoryStorage({
      [PLAYER_PREFERENCES_STORAGE_KEY]: JSON.stringify({
        schemaVersion: 0,
        preferences: {
          subtitleLanguage: 'fr-FR',
          preferredAudioTrack: 'ja-JP',
          playbackSpeed: 1.5,
          autoplayNext: true,
          qualityCeiling: '1080p',
          skipMode: 'auto',
        },
      }),
    });
    const migrated = createPlayerPreferencesStore({ storage: v0 });
    assert.deepEqual(migrated.get(), {
      subtitleLanguage: 'fr-FR',
      preferredAudioTrack: 'ja-JP',
      playbackSpeed: 1.5,
      autoplayNext: true,
      qualityCeiling: '1080p',
      skipMode: 'auto',
    });
    assert.ok(v0.values.get(PLAYER_PREFERENCES_STORAGE_KEY)?.includes('"schemaVersion":1'));

    const rawLegacyShape = createMemoryStorage({
      [PLAYER_PREFERENCES_STORAGE_KEY]: JSON.stringify({ subtitleLanguage: 'de-DE' }),
    });
    const rawMigrated = createPlayerPreferencesStore({ storage: rawLegacyShape });
    assert.equal(rawMigrated.get().subtitleLanguage, 'de-DE');
    assert.ok(rawLegacyShape.values.get(PLAYER_PREFERENCES_STORAGE_KEY)?.includes('"schemaVersion":1'));

    const v1 = createMemoryStorage({
      [PLAYER_PREFERENCES_STORAGE_KEY]: serializePlayerPreferences({
        ...DEFAULT_PLAYER_PREFERENCES,
        autoplayNext: false,
      }),
      [AUTOPLAY_NEXT_STORAGE_KEY]: 'true',
    });
    const current = createPlayerPreferencesStore({ storage: v1 });
    assert.equal(current.get().autoplayNext, false);
    assert.equal(v1.values.has(AUTOPLAY_NEXT_STORAGE_KEY), false);
  });

  it('wires persisted preferences into player defaults and HUD/HUD-shortcut updates', () => {
    try {
      updatePlayerPreferences({
        subtitleLanguage: 'en-US',
        preferredAudioTrack: 'ja-JP',
        playbackSpeed: 1.5,
        autoplayNext: true,
        qualityCeiling: '720p',
        skipMode: 'auto',
      });
      const initial = createInitialPlayerViewState();
      assert.equal(initial.playbackRate, 1.5);
      assert.equal(initial.audioTrack, 'ja-JP');
      assert.equal(initial.subtitleTrack, 'en-US');
      assert.equal(initial.autoplayNext, true);

      const { el } = mountComponent(SbcVideoPlayer);
      assert.equal(el.autoplayNext, true);
      assert.equal(el.autoSkipIntros, true);
      assert.equal(el.playerState.playbackRate, 1.5);
      el.autoSkipIntros = false;
      assert.equal(getPlayerPreferences().skipMode, 'manual');
      el.autoplayNext = false;
      assert.equal(readStoredAutoplayNext(), false);
      writeStoredAutoplayNext(true);
      assert.equal(readStoredAutoplayNext(), true);
      assert.equal(getPlayerPreferences().autoplayNext, true);
      el.disconnectedCallback();
    } finally {
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });
});
