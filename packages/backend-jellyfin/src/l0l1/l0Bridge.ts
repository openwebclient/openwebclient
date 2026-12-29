import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import {
  ContractError,
  createL0Envelope,
  normalizeContractError,
  type L0ResourceEnvelope,
  type L0ResourceType,
  type L0TrickplayDescriptor,
  type PlaybackSourceDescriptor,
} from '@openwebclient/backend-contract/l0';
import type { BackendCapabilities, MediaItem } from '@openwebclient/data-types';
import { JELLYFIN_CAPABILITIES } from '../capabilities.ts';
import { enrichJellyfinItem } from '../itemEnricher.ts';
import type { JellyfinMediaSource } from '../playbackMetadata.ts';
import { selectPlaybackStrategy } from '../streaming/strategy.ts';
import { normalizeTrickplayMetadata, toL0TrickplayDescriptor } from '../streaming/trickplayNormalize.ts';

/** L0 capability descriptor returned by `describeJellyfinL0Capabilities()`. */
export interface JellyfinL0CapabilitiesDescriptor {
  readonly providerId: 'jellyfin';
  readonly protocol: 'rest+ws';
  readonly capabilities: Readonly<BackendCapabilities>;
  readonly l1Capabilities: Readonly<{ vodLibrary: true; liveBroadcast: true; richMedia: true }>;
  readonly supportedResourceTypes: readonly L0ResourceType[];
  readonly supportedAuthFlows: readonly ('password' | 'quickConnect')[];
  readonly supportsDirectPlay: boolean;
  readonly supportsHlsTranscode: boolean;
  readonly supportsSyncPlay: boolean;
  readonly supportsLiveTvDvr: boolean;
  readonly supportsTrickplay: boolean;
  readonly supportsMediaSegments: boolean;
}

/** Normalized payload carried inside a Jellyfin `L0ResourceEnvelope`. */
export interface JellyfinL0MediaPayload {
  readonly item: MediaItem;
  readonly seriesId: string | null;
  readonly seasonId: string | null;
  readonly channelId: string | null;
  readonly playbackPositionTicks: number;
  readonly runTimeTicks: number;
  readonly sourceDescriptors: readonly PlaybackSourceDescriptor[];
  readonly trickplay: L0TrickplayDescriptor | null;
}

const RESOURCE_TYPE_MAP: Readonly<Record<string, L0ResourceType>> = {
  MOVIE: 'media', SERIES: 'series', SEASON: 'season', EPISODE: 'episode',
  TVCHANNEL: 'channel', CHANNEL: 'channel', PROGRAM: 'program', AUDIO: 'track',
  MUSICALBUM: 'album', BOOK: 'book', COMIC: 'comic', PHOTO: 'photo',
  BOXSET: 'collection', COLLECTION: 'collection', PLAYLIST: 'playlist',
};

/** Describes Jellyfin L0 + L1 provider capabilities, auth flows, and supported resource types. */
export const describeJellyfinL0Capabilities = (): JellyfinL0CapabilitiesDescriptor => {
  const supportedResourceTypes: readonly L0ResourceType[] = [
    'media', 'series', 'season', 'episode', 'channel', 'program',
    'collection', 'playlist', 'album', 'track', 'book', 'comic', 'photo',
  ];
  const supportedAuthFlows: readonly ('password' | 'quickConnect')[] = ['password', 'quickConnect'];

  return Object.freeze({
    providerId: 'jellyfin',
    protocol: 'rest+ws',
    capabilities: JELLYFIN_CAPABILITIES,
    l1Capabilities: Object.freeze({ vodLibrary: true, liveBroadcast: true, richMedia: true }),
    supportedResourceTypes,
    supportedAuthFlows,
    supportsDirectPlay: JELLYFIN_CAPABILITIES.directPlayTranscode,
    supportsHlsTranscode: JELLYFIN_CAPABILITIES.directPlayTranscode,
    supportsSyncPlay: JELLYFIN_CAPABILITIES.syncPlay,
    supportsLiveTvDvr: JELLYFIN_CAPABILITIES.liveTvEpg && JELLYFIN_CAPABILITIES.dvrTimers,
    supportsTrickplay: true,
    supportsMediaSegments: true,
  });
};

const readOptionalString = (obj: object, key: string): string | null => {
  const val = Reflect.get(obj, key);
  return typeof val === 'string' && val.length > 0 ? val : null;
};

const readOptionalNumber = (obj: object, key: string): number => {
  const val = Reflect.get(obj, key);
  return typeof val === 'number' && Number.isFinite(val) ? val : 0;
};

const isMediaSourceLike = (val: unknown): val is JellyfinMediaSource => {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
};

/** Normalizes a Jellyfin `BaseItemDto` payload into an L0-validated `L0ResourceEnvelope`. */
export const toL0MediaEnvelope = (
  origin: string,
  raw: RawMediaItemInput | (RawMediaItemInput & Readonly<Record<string, unknown>>),
  { accessToken, authHeader, correlationId }: { accessToken?: string | null; authHeader?: string; correlationId?: string } = {},
): L0ResourceEnvelope<JellyfinL0MediaPayload> => {
  const item = enrichJellyfinItem(origin, raw);
  const resourceType: L0ResourceType = RESOURCE_TYPE_MAP[item.kind] ?? 'media';
  const userDataRaw = Reflect.get(raw, 'UserData');

  const playbackPositionTicks = userDataRaw && typeof userDataRaw === 'object' ? readOptionalNumber(userDataRaw, 'PlaybackPositionTicks') : 0;
  const runTimeTicks = readOptionalNumber(raw, 'RunTimeTicks');
  const rawTrickplay = Reflect.get(raw, 'Trickplay');

  const trickplay = rawTrickplay !== undefined
    ? toL0TrickplayDescriptor(normalizeTrickplayMetadata({ origin, itemId: item.id, trickplayMap: rawTrickplay, accessToken: accessToken ?? null }))
    : null;

  const rawSources = Reflect.get(raw, 'MediaSources');
  const mediaSources = Array.isArray(rawSources) ? rawSources.filter(isMediaSourceLike) : [];
  const sourceDescriptors = mediaSources.map((source) =>
    selectPlaybackStrategy({
      origin, itemId: item.id, source, accessToken: accessToken ?? null,
      ...(authHeader ? { authHeader } : {}), trickplay,
    }).sourceDescriptor,
  );

  return createL0Envelope<JellyfinL0MediaPayload>({
    providerId: 'jellyfin',
    resourceType,
    id: item.id || 'jf-item-unknown',
    title: item.title,
    capabilities: { ...JELLYFIN_CAPABILITIES, vodLibrary: true, liveBroadcast: true, richMedia: true },
    payload: {
      item,
      seriesId: readOptionalString(raw, 'SeriesId'),
      seasonId: readOptionalString(raw, 'SeasonId'),
      channelId: readOptionalString(raw, 'ChannelId'),
      playbackPositionTicks,
      runTimeTicks,
      sourceDescriptors,
      trickplay,
    },
    ...(correlationId ? { meta: { correlationId } } : {}),
  });
};

/** Maps any Jellyfin REST/transport error into an L0 `ContractError` preserving `status` and `retryable`. */
export const toJellyfinContractError = (error: unknown, correlationId?: string): ContractError => {
  return normalizeContractError(error, { providerId: 'jellyfin', ...(correlationId ? { correlationId } : {}) });
};
