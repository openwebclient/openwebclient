import type { PlaybackActionItemLike, PlaybackActionPlayOptions, ResolvedPlaybackInfoLike } from './types/index.ts';

/** Resolves initial subtitle fallback URLs and burn-in flag from resolved playback info, item, or descriptors. */
export const resolveInitialSubtitlePolicy = (
  resolvedInfo: ResolvedPlaybackInfoLike | null,
  fullItem: PlaybackActionItemLike,
  playOptions: PlaybackActionPlayOptions | undefined,
  subtitlesUrl: string | null,
  assSubtitleUrl: string | null,
): {
  readonly subtitleFallbackUrls: ReadonlyArray<string> | undefined;
  readonly subtitleRequiresServerBurnIn: boolean | undefined;
} => {
  const trackId = playOptions?.subtitleTrackId;
  const descriptors = resolvedInfo?.subtitleTrackDescriptors;

  const activeDesc = trackId === 'off'
    ? undefined
    : descriptors?.find((d) =>
        trackId
          ? (d.id === trackId || d.language === trackId)
          : (d.default || (subtitlesUrl && d.url === subtitlesUrl) || (assSubtitleUrl && d.url === assSubtitleUrl)),
      ) ?? (trackId ? undefined : descriptors?.[0]);

  return {
    subtitleFallbackUrls: resolvedInfo?.subtitleFallbackUrls ?? fullItem.subtitleFallbackUrls ?? activeDesc?.fallbackUrls,
    subtitleRequiresServerBurnIn:
      resolvedInfo?.subtitleRequiresServerBurnIn ?? fullItem.subtitleRequiresServerBurnIn ?? activeDesc?.requiresServerBurnIn,
  };
};
