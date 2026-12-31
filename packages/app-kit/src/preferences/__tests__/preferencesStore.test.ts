import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STORE_ACTIONS, createEventBus, createReactiveStore } from '@openwebclient/core';
import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import {
  APP_PREFERENCES_SCHEMA_VERSION,
  APP_PREFERENCES_STORAGE_KEY,
  DEFAULT_APP_PREFERENCES,
  bindAppPreferencesToStore,
  createAppPreferencesStore,
  parseStoredAppPreferences,
  serializeAppPreferences,
  type AppPreferencesStorageLike,
} from '@openwebclient/app-kit/preferences';

const createMemoryStorage = (seed: Record<string, string> = {}): AppPreferencesStorageLike & { dump(): Record<string, string> } => {
  const map = new Map<string, string>(Object.entries(seed));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, value); },
    removeItem: (key) => { map.delete(key); },
    dump: () => Object.fromEntries(map.entries()),
  };
};

describe('app-kit/preferencesStore', () => {
  it('bootstraps with defaults and persists schemaVersion=1 envelope under STORAGE_KEYS.APP_PREFERENCES', () => {
    const storage = createMemoryStorage();
    const store = createAppPreferencesStore({ storage });

    assert.equal(APP_PREFERENCES_STORAGE_KEY, STORAGE_KEYS.APP_PREFERENCES);
    assert.deepEqual(store.get(), DEFAULT_APP_PREFERENCES);
    assert.equal(store.isStorageDegraded(), false);

    const raw = storage.getItem(STORAGE_KEYS.APP_PREFERENCES);
    assert.ok(raw);
    const parsed = JSON.parse(raw);
    assert.equal(parsed.schemaVersion, APP_PREFERENCES_SCHEMA_VERSION);
    assert.equal(parsed.preferences.theme, 'dark');
  });

  it('migrates legacy keys deterministically when no v1 envelope exists', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.DISPLAY_THEME]: 'light',
      [STORAGE_KEYS.BRAND_THEME]: 'midnight',
      [STORAGE_KEYS.PLAYER_PREFERENCES]: JSON.stringify({
        schemaVersion: 1,
        preferences: {
          subtitleLanguage: 'en-US',
          preferredAudioTrack: 'ja-JP',
          playbackSpeed: 1.5,
          autoplayNext: true,
        },
      }),
      [STORAGE_KEYS.SERVERS]: JSON.stringify({ activeServerId: 'srv-home' }),
    });

    const store = createAppPreferencesStore({ storage });
    const prefs = store.get();
    assert.equal(prefs.theme, 'light');
    assert.equal(prefs.brandTheme, 'midnight');
    assert.equal(prefs.subtitleLang, 'en-US');
    assert.equal(prefs.audioLang, 'ja-JP');
    assert.equal(prefs.playbackRate, 1.5);
    assert.equal(prefs.autoplayNext, true);
    assert.equal(prefs.activeServerId, 'srv-home');
  });

  it('prefers valid v1 envelope over legacy keys', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.DISPLAY_THEME]: 'light',
      [STORAGE_KEYS.APP_PREFERENCES]: serializeAppPreferences({
        ...DEFAULT_APP_PREFERENCES,
        theme: 'dark',
        volume: 0.4,
        muted: true,
        activeProfileId: 'prof-2',
      }),
    });

    const store = createAppPreferencesStore({ storage });
    assert.equal(store.get().theme, 'dark');
    assert.equal(store.get().volume, 0.4);
    assert.equal(store.get().muted, true);
    assert.equal(store.get().activeProfileId, 'prof-2');
  });

  it('recovers safely from corrupted JSON, out-of-range fields, and future schema versions', () => {
    const corrupt = parseStoredAppPreferences('{bad-json');
    assert.equal(corrupt.needsRewrite, true);
    assert.deepEqual(corrupt.preferences, DEFAULT_APP_PREFERENCES);

    const future = parseStoredAppPreferences(JSON.stringify({ schemaVersion: 99, preferences: { theme: 'light' } }));
    assert.equal(future.needsRewrite, false);
    assert.deepEqual(future.preferences, DEFAULT_APP_PREFERENCES);

    const storage = createMemoryStorage({
      [STORAGE_KEYS.APP_PREFERENCES]: JSON.stringify({
        schemaVersion: 1,
        preferences: { theme: 'neon', playbackRate: 99, volume: -5, subtitleStyle: { backgroundOpacity: 2 } },
      }),
    });
    const store = createAppPreferencesStore({ storage });
    assert.equal(store.get().theme, 'dark');
    assert.equal(store.get().playbackRate, 1);
    assert.equal(store.get().volume, 1);
    assert.equal(store.get().subtitleStyle.backgroundOpacity, 0.75);
  });

  it('degrades gracefully without throwing on SecurityError and QuotaExceededError', () => {
    const throwingStorage: AppPreferencesStorageLike = {
      getItem: () => { throw new DOMException('Blocked', 'SecurityError'); },
      setItem: () => { throw new DOMException('Quota exceeded', 'QuotaExceededError'); },
    };

    const store = createAppPreferencesStore({ storage: throwingStorage });
    assert.equal(store.isStorageDegraded(), true);
    const updated = store.update({ theme: 'light', volume: 0.6, muted: true, subtitleStyle: { fontSize: 'large' } });
    assert.equal(updated.theme, 'light');
    assert.equal(updated.volume, 0.6);
    assert.equal(updated.muted, true);
    assert.equal(updated.subtitleStyle.fontSize, 'large');
  });

  it('notifies subscribers reactively only when preferences change and syncs with ReactiveStore', () => {
    const storage = createMemoryStorage();
    const prefsStore = createAppPreferencesStore({ storage });
    const events: string[] = [];
    const unsub = prefsStore.subscribe((next) => { events.push(`${next.theme}:${next.audioLang}`); }, { immediate: true });

    prefsStore.update({ theme: 'dark' }); // no-op
    prefsStore.update({ theme: 'light' });
    unsub();
    prefsStore.update({ audioLang: 'es-ES' });
    assert.deepEqual(events, ['dark:default', 'light:default']);

    const clientStore = createReactiveStore({ eventBus: createEventBus() });
    const unbind = bindAppPreferencesToStore(prefsStore, clientStore);
    assert.equal(clientStore.getState().settings.audioLanguage, 'es-ES');

    // External prefsStore update propagates to clientStore
    prefsStore.update({ audioLang: 'de-DE', subtitleLang: 'de-DE', activeProfileId: 'prof-7' });
    assert.equal(clientStore.getState().settings.audioLanguage, 'de-DE');
    assert.equal(clientStore.getState().settings.closedCaptions, true);
    assert.equal(clientStore.getState().profiles.activeProfileId, 'prof-7');

    // clientStore dispatch propagates back to prefsStore
    clientStore.dispatch(STORE_ACTIONS.SETTINGS_UPDATE, { subtitleLanguage: 'fr-FR' });
    assert.equal(prefsStore.get().subtitleLang, 'fr-FR');
    clientStore.dispatch(STORE_ACTIONS.PROFILE_SELECT, 'prof-42');
    assert.equal(prefsStore.get().activeProfileId, 'prof-42');

    // reset() restores defaults and notifies
    const reset = prefsStore.reset();
    assert.deepEqual(reset, DEFAULT_APP_PREFERENCES);
    unbind();
  });

  it('migrates legacy autoplay-next key and handles null storage / maxBandwidthBps', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.PLAYER_AUTOPLAY_NEXT_LEGACY]: 'true',
      [STORAGE_KEYS.WORKBENCH_SERVERS]: JSON.stringify({ activeId: 'srv-wb' }),
    });
    const store = createAppPreferencesStore({ storage });
    assert.equal(store.get().autoplayNext, true);
    assert.equal(store.get().activeServerId, 'srv-wb');
    const updated = store.update({ maxBandwidthBps: 4_500_000 });
    assert.equal(updated.maxBandwidthBps, 4_500_000);

    const memStore = createAppPreferencesStore({ storage: null });
    assert.equal(memStore.get().theme, 'dark');
    assert.equal(memStore.update({ theme: 'light' }).theme, 'light');
  });
});
