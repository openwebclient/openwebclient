export {
  diffSubtitleTrackManifest,
  type SubtitleTrackManifestDiff,
} from './manifestDiff.ts';
export {
  createSubtitleFallbackResolver,
  fetchSubtitleWithFallback,
  type FetchSubtitleFallbackOptions,
  type FetchSubtitleFallbackResult,
  type SubtitleTextFetcher,
} from './fallbackResolver.ts';
