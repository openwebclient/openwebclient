import { ensureSharedChildEl } from './domHelpers.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Options for rendering the shared `/live-tv` view. */
export interface SharedLiveTvViewOptions<TGuide extends object = HTMLElement> {
  readonly guideEl?: TGuide | null;
  readonly seededGuides: WeakSet<object>;
  readonly initGuide: (guide: TGuide) => void;
}

/** Seeds and renders `<sbc-live-tv-guide>` once per mounted host. */
export const renderSharedLiveTvView = <TGuide extends object>(
  options: SharedLiveTvViewOptions<TGuide>,
): boolean => {
  const { guideEl, seededGuides, initGuide } = options;
  if (!guideEl || seededGuides.has(guideEl)) return false;
  seededGuides.add(guideEl);
  initGuide(guideEl);
  return true;
};

/** Minimal `<sbc-source-launcher>` element contract. */
export interface SharedSourceLauncherElementLike extends HTMLElement {
  deviceContext?: unknown;
  eventBus?: unknown;
}

/** Options for rendering the shared `/open-media` view. */
export interface SharedOpenMediaViewOptions {
  readonly host?: HTMLElement | null;
  readonly launcherEl?: SharedSourceLauncherElementLike | null;
  readonly deviceContext: unknown;
  readonly eventBus: unknown;
}

/** Hydrates `/open-media` `<sbc-source-launcher>` with `deviceContext` and `eventBus`. */
export const renderSharedOpenMediaView = (options: SharedOpenMediaViewOptions): void => {
  const launcher =
    options.launcherEl ??
    (options.host ? ensureSharedChildEl<SharedSourceLauncherElementLike>(options.host, SBC_TAGS.SOURCE_LAUNCHER, SBC_TAGS.SOURCE_LAUNCHER) : null);
  if (!launcher) return;
  launcher.deviceContext = options.deviceContext;
  launcher.eventBus = options.eventBus;
};

/** Minimal `<sbc-profile-switcher>` / `<sbc-profile-manager>` element contract. */
export interface SharedProfilesElementLike extends HTMLElement {
  profiles?: ReadonlyArray<object> | null | undefined;
  activeProfileId?: string | null | undefined;
}

/** Options for rendering the shared `/profiles` view. */
export interface SharedProfilesViewOptions {
  readonly host?: HTMLElement | null;
  readonly profilesEl?: SharedProfilesElementLike | null;
  readonly profiles: ReadonlyArray<object>;
  readonly activeProfileId?: string | null | undefined;
}

/** Populates `/profiles` element with household profiles. */
export const renderSharedProfilesView = (options: SharedProfilesViewOptions): void => {
  const profilesEl =
    options.profilesEl ??
    (options.host ? ensureSharedChildEl<SharedProfilesElementLike>(options.host, SBC_TAGS.PROFILE_SWITCHER, SBC_TAGS.PROFILE_SWITCHER) : null);
  if (!profilesEl) return;
  profilesEl.profiles = [...options.profiles];
  if (options.activeProfileId !== undefined) profilesEl.activeProfileId = options.activeProfileId;
};

/** Options for rendering the shared `/player` and `/player/:id` view. */
export interface SharedPlayerViewOptions<TMounted extends { playerState?: unknown }> {
  readonly ensureMounted: () => TMounted | null;
  readonly syncPlayer: (mounted: TMounted | null) => void;
  readonly headingEl?: HTMLElement | null;
  readonly subEl?: HTMLElement | null;
  readonly displayItem?: {
    readonly title: string;
    readonly kind: string;
    readonly streamFormat: string;
    readonly synopsis: string;
  } | null;
}

/** Mounts `<sbc-video-player>`, syncs state, and updates heading/subtitle metadata. */
export const renderSharedPlayerView = <TMounted extends { playerState?: unknown }>(
  options: SharedPlayerViewOptions<TMounted>,
): TMounted | null => {
  const mounted = options.ensureMounted();
  options.syncPlayer(mounted);
  if (options.displayItem) {
    if (options.headingEl) options.headingEl.textContent = options.displayItem.title;
    if (options.subEl) {
      options.subEl.textContent =
        `${options.displayItem.kind} · ${options.displayItem.streamFormat.toUpperCase()} — ${options.displayItem.synopsis}`;
    }
  }
  return mounted;
};
