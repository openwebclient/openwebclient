import { ADMIN_INGEST_CAPABILITY, isAdminIngestStorageExtension, type AdminIngestStorageExtension } from './adminIngest.ts';
import { FEDERATED_SOCIAL_CAPABILITY, isFederatedSocialExtension, type FederatedSocialExtension } from './federatedSocial.ts';
import { LIVE_BROADCAST_CAPABILITY, isLiveBroadcastExtension, type LiveBroadcastExtension } from './liveBroadcast.ts';
import { RICH_MEDIA_CAPABILITY, isRichMediaExtension, type RichMediaExtension } from './richMedia.ts';
import { VOD_LIBRARY_CAPABILITY, isVodLibraryExtension, type VodLibraryExtension } from './vodLibrary.ts';

export {
  ADMIN_INGEST_CAPABILITY,
  isAdminIngestStorageExtension,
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
  isFederatedSocialExtension,
  type FederatedChannelSummary,
  type FederatedCommentRecord,
  type FederatedInstanceInfo,
  type FederatedSocialExtension,
  type FederationFollowResult,
} from './federatedSocial.ts';
export {
  LIVE_BROADCAST_CAPABILITY,
  isLiveBroadcastExtension,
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
  isRichMediaExtension,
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
  isVodLibraryExtension,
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

/** Structural adapter shape inspected by `hasL1Capability` and `getL1Extension`. */
export interface L1CapableAdapter {
  readonly capabilities?: Readonly<Record<string, boolean | undefined>> | object;
  readonly l1?: L1ExtensionRegistry;
}

const isValidExtensionSlice = (capability: L1CapabilityKey, slice: unknown): boolean => {
  switch (capability) {
    case VOD_LIBRARY_CAPABILITY:
      return isVodLibraryExtension(slice);
    case LIVE_BROADCAST_CAPABILITY:
      return isLiveBroadcastExtension(slice);
    case FEDERATED_SOCIAL_CAPABILITY:
      return isFederatedSocialExtension(slice);
    case RICH_MEDIA_CAPABILITY:
      return isRichMediaExtension(slice);
    case ADMIN_INGEST_CAPABILITY:
      return isAdminIngestStorageExtension(slice);
  }
};

/**
 * Checks whether an adapter or capability map advertises an opt-in L1 capability.
 * When `adapter.l1` is provided without explicit boolean disablement, validates the slice shape too.
 */
export const hasL1Capability = (adapterOrCaps: unknown, capability: L1CapabilityKey): boolean => {
  if (!adapterOrCaps || typeof adapterOrCaps !== 'object') return false;

  const caps = Reflect.get(adapterOrCaps, 'capabilities');
  const flagTarget = caps && typeof caps === 'object' ? caps : adapterOrCaps;
  const flagValue: unknown = Reflect.get(flagTarget, capability);
  if (flagValue === false) return false;
  if (flagValue === true) return true;

  const l1 = Reflect.get(adapterOrCaps, 'l1');
  if (!l1 || typeof l1 !== 'object') return false;
  return isValidExtensionSlice(capability, Reflect.get(l1, capability));
};

/** Returns the typed L1 extension slice when enabled and structurally valid, otherwise `null`. */
export const getL1Extension = <K extends L1CapabilityKey>(
  adapter: L1CapableAdapter | null | undefined,
  capability: K,
): NonNullable<L1ExtensionRegistry[K]> | null => {
  if (!adapter || !hasL1Capability(adapter, capability) || !adapter.l1) return null;
  const slice: unknown = Reflect.get(adapter.l1, capability);
  if (!isValidExtensionSlice(capability, slice)) return null;
  return adapter.l1[capability] ?? null;
};
