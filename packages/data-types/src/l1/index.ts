import { ADMIN_INGEST_CAPABILITY, type AdminIngestStorageExtension } from './adminIngest.ts';
import { FEDERATED_SOCIAL_CAPABILITY, type FederatedSocialExtension } from './federatedSocial.ts';
import { LIVE_BROADCAST_CAPABILITY, type LiveBroadcastExtension } from './liveBroadcast.ts';
import { RICH_MEDIA_CAPABILITY, type RichMediaExtension } from './richMedia.ts';
import { VOD_LIBRARY_CAPABILITY, type VodLibraryExtension } from './vodLibrary.ts';

export {
  ADMIN_INGEST_CAPABILITY,
  type AdminIngestStorageExtension,
  type LibraryScanTriggerResult,
  type MultipartCompletedPart,
  type MultipartPartSignInput,
  type MultipartPartSignResult,
  type MultipartUploadAbortInput,
  type MultipartUploadAbortResult,
  type MultipartUploadCompleteInput,
  type MultipartUploadCompleteResult,
  type MultipartUploadInitInput,
  type MultipartUploadInitResult,
  type ScheduledTaskSummary,
} from './adminIngest.ts';
export {
  FEDERATED_SOCIAL_CAPABILITY,
  type FederatedChannelSummary,
  type FederatedCommentRecord,
  type FederatedInstanceInfo,
  type FederatedSocialExtension,
  type FederationFollowResult,
} from './federatedSocial.ts';
export {
  LIVE_BROADCAST_CAPABILITY,
  type DvrScheduleInput,
  type DvrTimerRecord,
  type DvrTimerStatus,
  type EpgProgramEntry,
  type LiveBroadcastExtension,
  type LiveChannelDescriptor,
  type LiveChatMessage,
} from './liveBroadcast.ts';
export {
  RICH_MEDIA_CAPABILITY,
  type BookChapterDescriptor,
  type BookDescriptor,
  type ComicArchiveDescriptor,
  type MusicAlbumDescriptor,
  type MusicTrackDescriptor,
  type PhotoAssetDescriptor,
  type RichMediaExtension,
  type RichPlaylistDescriptor,
} from './richMedia.ts';
export {
  VOD_LIBRARY_CAPABILITY,
  type VodEpisodeSummary,
  type VodLibraryExtension,
  type VodMediaSegment,
  type VodPlayState,
  type VodSeasonSummary,
  type VodSeriesSummary,
  type VodTrickplaySheet,
} from './vodLibrary.ts';

/** Canonical keys for all L1 opt-in capability extensions. */
export type L1CapabilityKey =
  | typeof VOD_LIBRARY_CAPABILITY
  | typeof LIVE_BROADCAST_CAPABILITY
  | typeof FEDERATED_SOCIAL_CAPABILITY
  | typeof RICH_MEDIA_CAPABILITY
  | typeof ADMIN_INGEST_CAPABILITY;

/** Typed map of opt-in L1 extension slices attached to a backend adapter. */
export interface L1ExtensionRegistry {
  readonly vodLibrary?: VodLibraryExtension;
  readonly liveBroadcast?: LiveBroadcastExtension;
  readonly federatedSocial?: FederatedSocialExtension;
  readonly richMedia?: RichMediaExtension;
  readonly adminIngest?: AdminIngestStorageExtension;
}

/** Optional capability flags for L1 opt-in domains. */
export type L1CapabilityFlags = Readonly<Partial<Record<L1CapabilityKey, boolean>>>;

/** Structural adapter shape exposing L1 capability flags and extension slices. */
export interface L1CapableAdapter {
  readonly capabilities?: Readonly<Record<string, boolean | undefined>> | object;
  readonly l1?: L1ExtensionRegistry;
}
