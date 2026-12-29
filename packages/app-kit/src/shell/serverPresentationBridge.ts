import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { RUNTIME_CONFIG_EVENTS } from '@openwebclient/client-env-config';
import type { EventBus, Unsubscribe } from '@openwebclient/data-types/runtime';
import type { ContainerDisplayMatrixController } from '@openwebclient/ui-chrome';
import { loadThemePreset } from '@openwebclient/ui-tokens/catalog';
import { startBoundedViewTransition, type MotionMode, type ViewTransitionDocumentLike } from '@openwebclient/ui-tokens/motion';
import { applyDisplayTheme, applyTheme, DEFAULT_THEME_ID, type ThemeDefinition } from '@openwebclient/ui-tokens/theme';
import type { ServerConnectionStorageLike } from '../servers/types.ts';
import {
  readStoredBoolean,
  readStoredPresentationOverrides,
  toDisplayLayoutMode,
  toPresentationProfile,
  type PresentationOverrideState,
  type ServerPresentationProfileLike,
} from './presentationStorage.ts';

export type { PresentationOverrideState, ServerPresentationProfileLike };

/** Default storage key for the `autoThemeOnServerSwitch` user preference. */
export const DEFAULT_AUTO_THEME_STORAGE_KEY = STORAGE_KEYS.AUTO_THEME_ON_SERVER_SWITCH;
/** Default storage key for manual presentation overrides. */
export const DEFAULT_PRESENTATION_OVERRIDES_KEY = STORAGE_KEYS.PRESENTATION_OVERRIDES;

/** Options configuring `createServerPresentationBridge`. */
export interface ServerPresentationBridgeOptions {
  readonly eventBus?: EventBus | null;
  readonly displayController?: ContainerDisplayMatrixController | null;
  readonly storage?: ServerConnectionStorageLike | null;
  readonly autoThemeStorageKey?: string;
  readonly overridesStorageKey?: string;
  readonly motionMode?: MotionMode;
  readonly document?: ViewTransitionDocumentLike | null;
}

/** Controller managing automatic theme & Display Matrix layout switching on server profile change. */
export interface ServerPresentationBridge {
  getAutoThemeOnServerSwitch(): boolean;
  setAutoThemeOnServerSwitch(enabled: boolean): void;
  getManualOverrides(): PresentationOverrideState;
  setManualThemeOverride(themeId: string): Promise<ThemeDefinition>;
  setManualDisplayModeOverride(mode: string): Promise<void>;
  applyProfilePresentation(profile: ServerPresentationProfileLike | null): Promise<boolean>;
  resetPresentationOverrides(activeProfile?: ServerPresentationProfileLike | null): Promise<void>;
  dispose(): void;
}

/** Creates a reactive bridge that switches theme & Display Matrix layout on `SERVER_PROFILE_CHANGED`. */
export const createServerPresentationBridge = (
  options: ServerPresentationBridgeOptions = {},
): ServerPresentationBridge => {
  const storage = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  const autoKey = options.autoThemeStorageKey ?? DEFAULT_AUTO_THEME_STORAGE_KEY;
  const overridesKey = options.overridesStorageKey ?? DEFAULT_PRESENTATION_OVERRIDES_KEY;
  const displayCtrl = options.displayController ?? null;

  let autoEnabled = readStoredBoolean(storage, autoKey, true);
  let overrides: PresentationOverrideState = readStoredPresentationOverrides(storage, overridesKey);
  let lastProfile: ServerPresentationProfileLike | null = null;

  const persistOverrides = (next: PresentationOverrideState): void => {
    overrides = next;
    storage?.setItem(overridesKey, JSON.stringify(next));
  };

  const applyThemeAndDisplay = async (themeId?: string, displayMode?: string): Promise<void> => {
    const preset = themeId ? await loadThemePreset(themeId) : null;
    const transitionOpts = {
      ...(options.document !== undefined ? { document: options.document } : {}),
      ...(options.motionMode !== undefined ? { motionMode: options.motionMode } : {}),
    };

    await startBoundedViewTransition(() => {
      if (preset) applyTheme(preset);
      if (displayMode === 'dark' || displayMode === 'light') {
        applyDisplayTheme(displayMode);
      } else if (displayMode && displayCtrl) {
        const layoutMode = toDisplayLayoutMode(displayMode);
        if (layoutMode) displayCtrl.setOverrideMode(layoutMode);
      }
    }, transitionOpts);
  };

  const unsubs: Unsubscribe[] = [];
  if (options.eventBus) {
    unsubs.push(
      options.eventBus.on(RUNTIME_CONFIG_EVENTS.SERVER_PROFILE_CHANGED, (detail) => {
        void bridge.applyProfilePresentation(toPresentationProfile(detail));
      }),
    );
  }

  const bridge: ServerPresentationBridge = Object.freeze({
    getAutoThemeOnServerSwitch: () => autoEnabled,
    setAutoThemeOnServerSwitch: (enabled: boolean) => {
      autoEnabled = Boolean(enabled);
      storage?.setItem(autoKey, String(autoEnabled));
    },
    getManualOverrides: () => ({ ...overrides }),
    setManualThemeOverride: async (themeId: string) => {
      persistOverrides({ ...overrides, manualThemeId: themeId });
      const preset = await loadThemePreset(themeId);
      await applyThemeAndDisplay(preset.id, undefined);
      return preset;
    },
    setManualDisplayModeOverride: async (mode: string) => {
      persistOverrides({ ...overrides, manualDisplayMode: mode });
      await applyThemeAndDisplay(undefined, mode);
    },
    applyProfilePresentation: async (profile: ServerPresentationProfileLike | null) => {
      lastProfile = profile;
      if (!profile || !autoEnabled || profile.autoApplyPresentation === false) return false;

      const targetTheme = overrides.manualThemeId ?? profile.defaultThemeId;
      const targetDisplay = overrides.manualDisplayMode ?? profile.defaultDisplayMode;
      if (!targetTheme && !targetDisplay) return false;

      await applyThemeAndDisplay(targetTheme ?? undefined, targetDisplay ?? undefined);
      return true;
    },
    resetPresentationOverrides: async (activeProfile?: ServerPresentationProfileLike | null) => {
      persistOverrides({ manualThemeId: null, manualDisplayMode: null });
      const target = activeProfile ?? lastProfile;

      if (target && autoEnabled && target.autoApplyPresentation !== false) {
        await applyThemeAndDisplay(target.defaultThemeId ?? DEFAULT_THEME_ID, target.defaultDisplayMode);
      } else {
        await applyThemeAndDisplay(DEFAULT_THEME_ID, undefined);
        displayCtrl?.setStrictBinding(true);
      }
    },
    dispose: () => { while (unsubs.length > 0) unsubs.pop()?.(); },
  });

  return bridge;
};
