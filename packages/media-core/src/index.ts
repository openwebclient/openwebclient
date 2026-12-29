export {
  createAudioQueue,
  type AudioQueueState,
  type AudioTrackItem,
  type RepeatMode,
} from './audioQueue.ts';
export { createCastController, type CastBackendLike } from './castController.ts';
export {
  createDownloadManager,
  type DownloadBackendLike,
  type DownloadEntitlement,
  type DownloadEntry,
} from './downloadManager.ts';
export { resolveTrickplaySpritePosition, type JellyfinTrickplayInfo, type TrickplaySpriteFrame } from './jellyfin/index.ts';
export {
  SUPPORTED_VLC_PROTOCOLS,
  createYouTubeEmbedAdapter,
  resolveNetworkStream,
  type IframeElementLike,
  type NetworkPlaybackStrategy,
  type ParsedNetworkStream,
  type ResolveNetworkStreamOptions,
  type VlcNetworkProtocol,
  type YouTubeEmbedAdapter,
  type YouTubeEmbedDescriptor,
} from './network/index.ts';
export {
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  StreamLoadTimeoutError,
  createInitialPlaybackState,
  createNativeVideoDriver,
  createPlaybackEngine,
  createTrickplayIndex,
  getDefaultVideoDriver,
  isStreamLoadTimeoutError,
  registerDefaultVideoDriver,
  resetDefaultVideoDriver,
  withStreamLoadTimeout,
  type CreatePlaybackEngineOptions,
  type RegisteredVideoDriverFactory,
  type RegisteredVideoDriverOptions,
} from './playback/index.ts';
export {
  createPlayerAnalyticsPlugin,
  createPlayerQoSPlugin,
  createQoeBeaconTransport,
  createSkipCuesPlugin,
  createStreamKeepAlivePlugin,
  createWatchHistoryPlugin,
  type CreateQoeBeaconTransportOptions,
  type PlayerAnalyticsPluginConfig,
  type PlayerQoSPluginConfig,
  type QoeBeaconRecord,
  type QoeBeaconTransport,
  type SkipCuesPlugin,
  type SkipCuesPluginConfig,
  type StreamKeepAlivePlugin,
  type StreamKeepAlivePluginConfig,
  type StreamLeaseResult,
  type WatchHistoryPlugin,
  type WatchHistoryPluginConfig,
  type WatchProgressPayload,
} from './plugins/index.ts';
export {
  createPrefetchCoordinator,
  type PreconnectDocumentLike,
  type PrefetchCoordinator,
  type PrefetchCoordinatorOptions,
  type PrefetchFetchLike,
  type PrefetchStats,
  type PrefetchTarget,
  type PrefetchedResource,
} from './prefetch/index.ts';
export {
  createEpisodeSelectors,
  episodeSelectors,
  type EpisodeSelectorStateLike,
  type EpisodeSlotLike,
} from './selectors/index.ts';
export type {
  DrmConfigInput,
  LoadPlaybackOptions,
  MediaSeekRange,
  PlaybackEngine,
  PlaybackHardwareConfig,
  PlaybackState,
  QosMetrics,
  StreamAdapterLike,
  SubtitleCue,
  SubtitleStyleOptions,
  TrickplayCue,
  VideoElementLike,
  VideoQualityLevel,
} from './types/index.ts';
export { markCorruptVideos, type QuarantineVideosResult, type VideoSourceCandidate } from './utils/index.ts';
export {
  episodeSlugRequiredStateValidate,
  episodeVideosRequiredStateValidate,
  setCatalogWatchers,
  type CatalogWatcherContext,
  type CatalogWatcherStateLike,
} from './watchers/index.ts';
