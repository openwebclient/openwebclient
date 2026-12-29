import { isRecord, safeJsonParse } from '@openwebclient/primitives/guards';
import type { DisplayLayoutMode } from '@openwebclient/ui-chrome';
import type { ServerConnectionStorageLike } from '../servers/types.ts';

/** Minimal server presentation contract consumed from `SERVER_PROFILE_CHANGED` events. */
export interface ServerPresentationProfileLike {
  readonly id?: string;
  readonly defaultThemeId?: string | undefined;
  readonly defaultDisplayMode?: string | undefined;
  readonly autoApplyPresentation?: boolean | undefined;
}

/** Persisted manual presentation override snapshot. */
export interface PresentationOverrideState {
  readonly manualThemeId?: string | null;
  readonly manualDisplayMode?: string | null;
}

const DISPLAY_LAYOUT_MODE_LIST: ReadonlyArray<DisplayLayoutMode> = [
  'mobile-compact', 'mobile-landscape', 'tablet-split', 'desktop-standard', 'desktop-wide', 'tv-compact', 'tv-10ft',
];

/** Narrows a raw string to a valid Display Matrix layout mode or returns `null`. */
export const toDisplayLayoutMode = (value: string): DisplayLayoutMode | null =>
  DISPLAY_LAYOUT_MODE_LIST.find((mode) => mode === value) ?? null;

/** Extracts a secret-free presentation profile from an EventBus detail payload. */
export const toPresentationProfile = (detail: unknown): ServerPresentationProfileLike | null => {
  const candidate = isRecord(detail) && 'current' in detail ? detail['current'] : detail;
  if (!isRecord(candidate)) return null;
  return {
    ...(typeof candidate['id'] === 'string' ? { id: candidate['id'] } : {}),
    ...(typeof candidate['defaultThemeId'] === 'string' ? { defaultThemeId: candidate['defaultThemeId'] } : {}),
    ...(typeof candidate['defaultDisplayMode'] === 'string' ? { defaultDisplayMode: candidate['defaultDisplayMode'] } : {}),
    ...(typeof candidate['autoApplyPresentation'] === 'boolean' ? { autoApplyPresentation: candidate['autoApplyPresentation'] } : {}),
  };
};

/** Reads a persisted boolean flag from storage with fallback. */
export const readStoredBoolean = (storage: ServerConnectionStorageLike | null, key: string, fallback: boolean): boolean => {
  if (!storage) return fallback;
  const raw = storage.getItem(key);
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return fallback;
};

/** Reads persisted manual theme/display overrides from storage. */
export const readStoredPresentationOverrides = (
  storage: ServerConnectionStorageLike | null,
  key: string,
): PresentationOverrideState => {
  if (!storage) return {};
  const parsed = safeJsonParse(storage.getItem(key) ?? '');
  if (!isRecord(parsed)) return {};
  return {
    manualThemeId: typeof parsed['manualThemeId'] === 'string' ? parsed['manualThemeId'] : null,
    manualDisplayMode: typeof parsed['manualDisplayMode'] === 'string' ? parsed['manualDisplayMode'] : null,
  };
};
