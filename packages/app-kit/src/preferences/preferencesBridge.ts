import { STORE_ACTIONS } from '@openwebclient/core';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import { selectStoreSnapshot } from '../shell/selectors/storeSelectors.ts';
import type { AppPreferencesStore } from './preferencesStore.ts';

/**
 * Synchronizes `AppPreferencesStore` with `ReactiveStore<ClientState>`
 * (`settings.audioLanguage`, `settings.subtitleLanguage`, `settings.autoplayNext`,
 * `settings.closedCaptions`, and `profiles.activeProfileId`).
 */
export const bindAppPreferencesToStore = (
  prefsStore: AppPreferencesStore,
  store: ReactiveStore<ClientState>,
): (() => void) => {
  let syncing = false;

  const applyPrefsToClientStore = (prefs: ReturnType<AppPreferencesStore['get']>): void => {
    const state = selectStoreSnapshot(store);
    const closedCaptions = prefs.subtitleLang !== 'off';
    const settingsChanged =
      state.settings.audioLanguage !== prefs.audioLang ||
      state.settings.subtitleLanguage !== prefs.subtitleLang ||
      state.settings.autoplayNext !== prefs.autoplayNext ||
      state.settings.closedCaptions !== closedCaptions;

    if (settingsChanged) {
      store.dispatch(STORE_ACTIONS.SETTINGS_UPDATE, {
        audioLanguage: prefs.audioLang,
        subtitleLanguage: prefs.subtitleLang,
        autoplayNext: prefs.autoplayNext,
        closedCaptions,
      });
    }

    if (prefs.activeProfileId && state.profiles.activeProfileId !== prefs.activeProfileId) {
      store.dispatch(STORE_ACTIONS.PROFILE_SELECT, prefs.activeProfileId);
    }
  };

  syncing = true;
  try {
    applyPrefsToClientStore(prefsStore.get());
  } finally {
    syncing = false;
  }

  const unsubPrefs = prefsStore.subscribe((next) => {
    if (syncing) return;
    syncing = true;
    try {
      applyPrefsToClientStore(next);
    } finally {
      syncing = false;
    }
  });

  const unsubStore = store.subscribe((state) => {
    if (syncing) return;
    syncing = true;
    try {
      prefsStore.update({
        audioLang: state.settings.audioLanguage,
        subtitleLang: state.settings.subtitleLanguage,
        autoplayNext: state.settings.autoplayNext,
        ...(state.profiles.activeProfileId !== undefined
          ? { activeProfileId: state.profiles.activeProfileId }
          : {}),
      });
    } finally {
      syncing = false;
    }
  });

  return () => {
    unsubPrefs();
    unsubStore();
  };
};
