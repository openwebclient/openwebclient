/** Normalized episode slot metadata stored under catalog state keys. */
export interface EpisodeSlotLike {
  id?: string;
  title?: string | Record<string, string>;
  durationSec?: number;
  duration?: number;
  synopsis?: string;
  rating?: string;
  thumbnailUrl?: string;
  posterUrl?: string;
}

/** Store state slice shape read by episode metadata selectors. */
export interface EpisodeSelectorStateLike {
  locale?: string;
  catalog?: Record<string, EpisodeSlotLike | null | undefined>;
  [key: string]: unknown;
}

const isEpisodeSlot = (value: unknown): value is EpisodeSlotLike => {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
};

export const createEpisodeSelectors = (
  episodeKey = 'currentEpisode',
): Record<string, (state?: EpisodeSelectorStateLike | null) => unknown> => {
  const readSlot = (state?: EpisodeSelectorStateLike | null): EpisodeSlotLike | null => {
    const fromCatalog = state?.catalog?.[episodeKey];
    if (fromCatalog) return fromCatalog;
    const rawDirect = state?.[episodeKey];
    return isEpisodeSlot(rawDirect) ? rawDirect : null;
  };

  return {
    // currentEpisode
    // nextEpisode
    [episodeKey]: (state?: EpisodeSelectorStateLike | null) => {
      return readSlot(state);
    },

    // currentEpisodeId
    // nextEpisodeId
    [`${episodeKey}Id`]: (state?: EpisodeSelectorStateLike | null): string | null => {
      return readSlot(state)?.id ?? null;
    },

    // currentEpisodeTitle
    // nextEpisodeTitle
    [`${episodeKey}Title`]: (state?: EpisodeSelectorStateLike | null): string => {
      const slot = readSlot(state);
      if (!slot) return '';
      if (typeof slot.title === 'string') return slot.title;
      if (slot.title && typeof slot.title === 'object') {
        const locale = String(state?.locale || 'en-US').toLowerCase();
        return slot.title[locale] ?? Object.values(slot.title)[0] ?? '';
      }
      return '';
    },

    // currentEpisodeDuration
    // nextEpisodeDuration
    [`${episodeKey}Duration`]: (
      state?: EpisodeSelectorStateLike | null,
    ): number | null => {
      const duration = readSlot(state)?.durationSec ?? readSlot(state)?.duration;
      return typeof duration === 'number' && Number.isFinite(duration) ? duration : null;
    },

    // currentEpisodeSynopsis
    // nextEpisodeSynopsis
    [`${episodeKey}Synopsis`]: (
      state?: EpisodeSelectorStateLike | null,
    ): string => {
      return readSlot(state)?.synopsis ?? '';
    },

    // currentEpisodeRating
    // nextEpisodeRating
    [`${episodeKey}Rating`]: (
      state?: EpisodeSelectorStateLike | null,
    ): string => {
      return readSlot(state)?.rating ?? '';
    },

    // currentEpisodeThumbnail
    // nextEpisodeThumbnail
    [`${episodeKey}Thumbnail`]: (
      state?: EpisodeSelectorStateLike | null,
    ): string => {
      return readSlot(state)?.thumbnailUrl ?? readSlot(state)?.posterUrl ?? '';
    },
  };
};

/** Prebuilt selector map reading `currentEpisode*` and `nextEpisode*` fields from state. */
export const episodeSelectors = Object.freeze({
  ...createEpisodeSelectors('currentEpisode'),
  ...createEpisodeSelectors('nextEpisode'),
});
