import { ensureSharedChildEl } from './domHelpers.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Options for rendering the `/cast` remote casting target picker view. */
export interface SharedCastViewOptions {
  readonly host: HTMLElement;
  readonly supported: boolean;
  readonly selectedSessionId: string | null;
  readonly sessions: ReadonlyArray<Record<string, unknown>>;
}

/** Renders the `/cast` remote casting target picker view. */
export const renderSharedCastView = (options: SharedCastViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.CAST_PICKER, SBC_TAGS.CAST_PICKER, (el) => {
    Object.assign(el, {
      castState: {
        supported: options.supported,
        selectedSessionId: options.selectedSessionId,
        sessions: [...options.sessions],
      },
    });
  });

/** Options for rendering the `/community/:id` trailer preview and comments view. */
export interface SharedCommunityViewOptions {
  readonly host: HTMLElement;
  readonly itemId: string;
  readonly title: string;
  readonly posterUrl?: string;
  readonly trailerUrl?: string;
  readonly comments?: ReadonlyArray<Record<string, unknown>>;
}

const DEFAULT_COMMUNITY_COMMENTS = [
  { id: 'c-1', author: 'Viewer01', body: 'Great soundtrack.', rating: 5 },
  { id: 'c-2', author: 'Viewer02', body: 'Unexpected ending.', spoiler: true, rating: 5 },
];

/** Renders the `/community/:id` trailer preview and viewer comments view. */
export const renderSharedCommunityView = (options: SharedCommunityViewOptions): HTMLElement => {
  ensureSharedChildEl(options.host, SBC_TAGS.TRAILER_PREVIEW, SBC_TAGS.TRAILER_PREVIEW, (el) => {
    Object.assign(el, {
      item: {
        itemId: options.itemId,
        title: options.title,
        posterUrl: options.posterUrl ?? '',
        trailerUrl: options.trailerUrl ?? 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4',
      },
    });
  });
  return ensureSharedChildEl(options.host, SBC_TAGS.COMMUNITY_PANEL, SBC_TAGS.COMMUNITY_PANEL, (el) => {
    Object.assign(el, {
      itemId: options.itemId,
      comments: options.comments ? [...options.comments] : DEFAULT_COMMUNITY_COMMENTS,
    });
  });
};

/** Options for rendering the `/syncplay` group watch party panel view. */
export interface SharedSyncplayViewOptions {
  readonly host: HTMLElement;
  readonly syncState: Record<string, unknown>;
}

/** Renders the `/syncplay` group watch party panel view. */
export const renderSharedSyncplayView = (options: SharedSyncplayViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.SYNCPLAY_PANEL, SBC_TAGS.SYNCPLAY_PANEL, (el) => {
    Object.assign(el, { syncState: options.syncState });
  });

/** Options for rendering the `/live-countdown/:id` upcoming broadcast countdown view. */
export interface SharedLiveCountdownViewOptions {
  readonly host: HTMLElement;
  readonly id: string;
  readonly title: string;
  readonly startsAtIso?: string;
  readonly endsAtIso?: string;
}

/** Renders the `/live-countdown/:id` upcoming live broadcast countdown view. */
export const renderSharedLiveCountdownView = (options: SharedLiveCountdownViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.LIVE_COUNTDOWN, SBC_TAGS.LIVE_COUNTDOWN, (el) => {
    Object.assign(el, {
      eventInfo: {
        id: options.id,
        title: options.title,
        startsAtIso: options.startsAtIso ?? new Date().toISOString(),
        ...(options.endsAtIso ? { endsAtIso: options.endsAtIso } : {}),
      },
    });
  });

/** Options for rendering the `/end-slate` post-playback recommendations view. */
export interface SharedEndSlateViewOptions {
  readonly host: HTMLElement;
  readonly completedItem?: Record<string, unknown> | null;
  readonly upNextItem?: Record<string, unknown> | null;
  readonly countdownSec?: number;
  readonly recommendations?: ReadonlyArray<Record<string, unknown>>;
}

/** Renders the `/end-slate` post-playback up-next and recommendations view. */
export const renderSharedEndSlateView = (options: SharedEndSlateViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.END_SLATE, SBC_TAGS.END_SLATE, (el) => {
    Object.assign(el, {
      endSlateData: {
        completedItem: options.completedItem ?? null,
        upNextItem: options.upNextItem ?? null,
        countdownSec: options.countdownSec ?? 15,
        recommendations: options.recommendations ? [...options.recommendations] : [],
      },
    });
  });
