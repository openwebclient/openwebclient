import { ensureSharedChildEl, renderSharedPanelHeader } from './domHelpers.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Options for rendering the `/libraries` index view. */
export interface SharedLibrariesViewOptions {
  readonly host: HTMLElement;
  readonly items: ReadonlyArray<Record<string, unknown>>;
  readonly titleText?: string;
}

/** Renders the `/libraries` index view with studio key-art cards and title counts. */
export const renderSharedLibrariesView = (options: SharedLibrariesViewOptions): HTMLElement => {
  renderSharedPanelHeader(options.host, 'Media Libraries', 'Browse libraries or start playback.');
  return ensureSharedChildEl(options.host, SBC_TAGS.CAROUSEL, SBC_TAGS.CAROUSEL, (el) => {
    Object.assign(el, {
      titleText: options.titleText ?? `Media Libraries (${options.items.length})`,
      items: [...options.items],
    });
  });
};

/** Options for rendering the `/music` hub view. */
export interface SharedMusicViewOptions {
  readonly host: HTMLElement;
  readonly musicState?: Record<string, unknown>;
}

const DEFAULT_MUSIC_STATE = {
  albumTitle: 'Original Soundtrack',
  artistName: 'OpenClient Orchestra',
  tracks: [
    { id: 'track-1', title: 'Main Overture', durationLabel: '3:42' },
    { id: 'track-2', title: 'Night Skyline', durationLabel: '4:15' },
  ],
  lyrics: [
    { timeSec: 0, text: '[Instrumental Intro]' },
    { timeSec: 12, text: 'Across the horizon of stars' },
  ],
  chapters: [
    { id: 'ch-1', title: 'Chapter 1: Departure', startSec: 0 },
    { id: 'ch-2', title: 'Chapter 2: Arrival', startSec: 420 },
  ],
};

/** Renders the `/music` album, tracklist, lyrics, and chapters hub view. */
export const renderSharedMusicView = (options: SharedMusicViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.MUSIC_HUB, SBC_TAGS.MUSIC_HUB, (el) => {
    Object.assign(el, { musicState: options.musicState ?? DEFAULT_MUSIC_STATE });
  });

/** Options for rendering the `/photos` gallery viewer view. */
export interface SharedPhotosViewOptions {
  readonly host: HTMLElement;
  readonly photos: ReadonlyArray<{ readonly id: string; readonly title: string; readonly url: string; readonly resolution?: string }>;
}

/** Renders the `/photos` gallery viewer populated with studio key-frame stills. */
export const renderSharedPhotosView = (options: SharedPhotosViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.PHOTO_VIEWER, SBC_TAGS.PHOTO_VIEWER, (el) => {
    Object.assign(el, { photos: [...options.photos] });
  });

/** Options for rendering the `/downloads` offline media queue view. */
export interface SharedDownloadsViewOptions {
  readonly host: HTMLElement;
  readonly downloads: ReadonlyArray<unknown>;
}

/** Renders the `/downloads` offline media queue view. */
export const renderSharedDownloadsView = (options: SharedDownloadsViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.DOWNLOADS_PANEL, SBC_TAGS.DOWNLOADS_PANEL, (el) => {
    Object.assign(el, { downloads: [...options.downloads] });
  });

/** Options for rendering the `/history` recently played titles view. */
export interface SharedHistoryViewOptions {
  readonly host: HTMLElement;
  readonly items: ReadonlyArray<Record<string, unknown>>;
}

/** Renders the `/history` recently played titles view or an empty-state fallback. */
export const renderSharedHistoryView = (options: SharedHistoryViewOptions): HTMLElement => {
  renderSharedPanelHeader(options.host, 'Watch History', 'Recently played titles and streams.');
  if (options.items.length === 0) {
    return ensureSharedChildEl(options.host, SBC_TAGS.EMPTY_STATE, SBC_TAGS.EMPTY_STATE, (el) => {
      Object.assign(el, { message: 'No watch history yet.' });
    });
  }
  return ensureSharedChildEl(options.host, SBC_TAGS.CAROUSEL, SBC_TAGS.CAROUSEL, (el) => {
    Object.assign(el, { titleText: 'Watch History', items: [...options.items] });
  });
};

/** Options for rendering the `/lists` user-curated custom lists view. */
export interface SharedListsViewOptions {
  readonly host: HTMLElement;
  readonly lists?: ReadonlyArray<{ readonly id: string; readonly name: string; readonly itemIds: ReadonlyArray<string> }>;
}

/** Renders the `/lists` user-curated custom media lists view. */
export const renderSharedListsView = (options: SharedListsViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.CUSTOM_LISTS, SBC_TAGS.CUSTOM_LISTS, (el) => {
    Object.assign(el, {
      lists: options.lists ? [...options.lists] : [{ id: 'list-weekend', name: 'Weekend Queue', itemIds: ['item-1', 'item-2'] }],
    });
  });

/** Options for rendering the `/calendar` release schedule view. */
export interface SharedCalendarViewOptions {
  readonly host: HTMLElement;
  readonly entries?: ReadonlyArray<Record<string, unknown>>;
}

const DEFAULT_CALENDAR_ENTRIES = [
  { id: 'sim-1', day: 'Mon', timeLabel: '14:00', title: 'Star Drifters', episodeLabel: 'EP 12', isDub: false },
  { id: 'sim-2', day: 'Mon', timeLabel: '16:30', title: 'Orbital Express', episodeLabel: 'EP 8', isDub: true },
];

/** Renders the `/calendar` release schedule and filter bar view. */
export const renderSharedCalendarView = (options: SharedCalendarViewOptions): HTMLElement => {
  ensureSharedChildEl(options.host, SBC_TAGS.CATALOG_FILTER_BAR, SBC_TAGS.CATALOG_FILTER_BAR);
  return ensureSharedChildEl(options.host, SBC_TAGS.RELEASE_CALENDAR, SBC_TAGS.RELEASE_CALENDAR, (el) => {
    Object.assign(el, { entries: options.entries ? [...options.entries] : DEFAULT_CALENDAR_ENTRIES });
  });
};
