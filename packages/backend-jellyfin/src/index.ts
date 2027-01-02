import { assertMediaBackendContract } from '@openwebclient/backend-contract/contract';
import { createJsonHttpClient, type FetchLike } from '@openwebclient/transport/http';
import type { L1ExtensionRegistry } from '@openwebclient/data-types/l1';
import type { EventBus } from '@openwebclient/data-types/runtime';
import type { DeviceContext } from '@openwebclient/data-types/device';
import { createJellyfinAdminAndMetadata } from './adminAndMetadata.ts';
import { createJellyfinAuthAndProfiles, type JellyfinAdapterState } from './authAndProfiles.ts';
import { JELLYFIN_CAPABILITIES, buildJellyfinDeviceProfile } from './capabilities.ts';
import { createJellyfinCatalog } from './catalog.ts';
import { createJellyfinRichMedia } from './domains/richMedia.ts';
import { createJellyfinEcosystem } from './ecosystem.ts';
import { describeJellyfinL0Capabilities, toJellyfinContractError, toL0MediaEnvelope } from './l0l1/l0Bridge.ts';
import { createJellyfinLiveBroadcastL1 } from './l0l1/liveBroadcastL1.ts';
import { createJellyfinRichMediaL1 } from './l0l1/richMediaL1.ts';
import { createJellyfinVodLibraryExtension } from './l0l1/vodLibrary.ts';
import {
  createJellyfinSocketClient,
  type CreateJellyfinSocketClientOptions,
  type JellyfinSocketClient,
  type WebSocketLike,
} from '@openwebclient/transport/socket';
import { JELLYFIN_AUTH_HEADER } from './streaming/strategyHelpers.ts';
import { createJellyfinUserDataAndPlayback } from './userDataAndPlayback.ts';

export type { JellyfinAdminAndMetadataApi } from './adminAndMetadata.ts';
export type { JellyfinAdapterState, JellyfinAuthResult, JellyfinQuickConnectPollResult } from './authAndProfiles.ts';
export {
  resolveTrickplaySpritePosition,
  type JellyfinTrickplayInfo,
  type TrickplaySpriteFrame,
} from './trickplaySprite.ts';
export { JELLYFIN_CAPABILITIES, buildJellyfinDeviceProfile } from './capabilities.ts';
export { probeBrowserDeviceProfile, type JellyfinProbedDeviceProfile, type MediaCapabilitiesLike } from './deviceProfileProber.ts';
export { enrichJellyfinItem } from './catalog.ts';
export { createJellyfinAdminSlice } from './domains/admin.ts';
export { createJellyfinLiveTv, normalizeEpgProgram, type NormalizedEpgProgram } from './domains/liveBroadcast.ts';
export { createJellyfinRichMedia, type AudioQueueTrack, type BookReadingProgress } from './domains/richMedia.ts';
export { describeJellyfinL0Capabilities, toJellyfinContractError, toL0MediaEnvelope, type JellyfinL0CapabilitiesDescriptor, type JellyfinL0MediaPayload } from './l0l1/l0Bridge.ts';
export { createJellyfinLiveBroadcastL1 } from './l0l1/liveBroadcastL1.ts';
export { createJellyfinRichMediaL1 } from './l0l1/richMediaL1.ts';
export { createJellyfinVodLibraryExtension } from './l0l1/vodLibrary.ts';
export {
  isStreamingFormat, selectPlaybackStrategy, STREAMING_FORMAT, STREAMING_FORMATS,
  type PlaybackStrategyResult, type PlaybackTrackDescriptor, type SelectPlaybackStrategyInput, type StreamingFormat,
} from './streaming/strategy.ts';
export { createJellyfinPlayStateReporter, type PlaybackProgressInput, type PlaybackStartInput, type PlaybackStoppedInput } from './streaming/playState.ts';
export { fetchTrickplayInfo } from './streaming/trickplay.ts';
export { normalizeTrickplayMetadata, toL0TrickplayDescriptor, type JellyfinTrickplayCue, type JellyfinTrickplayMap, type JellyfinTrickplaySpec, type TrickplayInfoResult } from './streaming/trickplayNormalize.ts';
export { extractDirectPlayDiagnostics, extractJellyfinSubtitleAssets, fetchJellyfinSkipSegments, type DirectPlayDiagnostics, type JellyfinMediaSource, type JellyfinMediaStream, type JellyfinSubtitleAssets } from './playbackMetadata.ts';
export { fetchMediaSegments, type MediaSegmentKind, type NormalizedMediaSegment } from './skipSegments.ts';
export { buildJellyfinSocketUrl, computeReconnectDelayMs, createJellyfinSocketClient, type CreateJellyfinSocketClientOptions, type JellyfinSocketClient, type SocketSubscriptionFrame, type WebSocketLike } from '@openwebclient/transport/socket';
export { JELLYFIN_SYNCPLAY_EVENT, JELLYFIN_SYNCPLAY_EVENTS, bindSyncPlaySocket, computeExpectedPositionSec, createSyncPlayReconciler, isJellyfinSyncPlayEvent, parseSyncPlaySocketPayload, reconcileSyncPlayState, type JellyfinSyncPlayEvent, type SyncPlayClockSnapshot, type SyncPlayEventKind, type SyncPlayIncomingEvent, type SyncPlayReconcileConfig, type SyncPlayReconcilePlan, type SyncPlayRoomState, type SyncPlayTransportState } from './syncPlayReconcile.ts';

/** Connection, client-header, and transport DI options for `createJellyfinBackendAdapter`. */
export interface CreateJellyfinBackendOptions {
  serverUrl?: string;
  accessToken?: string | null;
  userId?: string | null;
  clientName?: string;
  deviceName?: string;
  deviceId?: string;
  version?: string;
  fetchImpl?: FetchLike | null;
  deviceContext?: Pick<DeviceContext, 'label' | 'playbackProfile'> | null;
}

/** Instantiates a contract-validated Jellyfin REST + WebSocket DI backend adapter. */
export const createJellyfinBackendAdapter = ({
  serverUrl = 'http://localhost:8096', accessToken = null, userId = null,
  clientName = 'OpenClient Media', deviceName = 'Browser Client', deviceId = 'openclient-device-1',
  version = '0.1.0', fetchImpl = typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null, deviceContext = null,
}: CreateJellyfinBackendOptions = {}) => {
  const origin = String(serverUrl).replace(/\/+$/, '');
  const state: JellyfinAdapterState = { accessToken: accessToken ?? null, userId: userId ?? null, currentUser: null };

  const buildMediaBrowserAuthHeader = (): string => {
    const safe = (v: unknown) => String(v || '').replace(/"/g, '');
    const parts = [
      `Client="${safe(clientName)}"`,
      `Device="${safe(deviceContext?.label || deviceName)}"`,
      `DeviceId="${safe(deviceId)}"`,
      `Version="${safe(version)}"`,
    ];
    if (state.accessToken) parts.push(`Token="${safe(state.accessToken)}"`);
    return `${JELLYFIN_AUTH_HEADER.MEDIA_BROWSER_SCHEME} ${parts.join(', ')}`;
  };

  const request = createJsonHttpClient({
    origin,
    fetchImpl,
    errorPrefix: 'JELLYFIN',
    getHeaders: () => ({ authorization: buildMediaBrowserAuthHeader() }),
  });

  const catalog = createJellyfinCatalog({ request, state, origin });
  const { userData, playback } = createJellyfinUserDataAndPlayback({
    request,
    state,
    origin,
    buildDeviceProfile: () => buildJellyfinDeviceProfile({ deviceContext, deviceName }),
    getAuthHeader: buildMediaBrowserAuthHeader,
  });
  const ecosystem = createJellyfinEcosystem({ request, state, origin });
  const richMedia = createJellyfinRichMedia({ request, state, origin });

  const l1: L1ExtensionRegistry = Object.freeze({
    vodLibrary: createJellyfinVodLibraryExtension({ catalog, playback, userData }),
    liveBroadcast: createJellyfinLiveBroadcastL1(ecosystem.liveTv),
    richMedia: createJellyfinRichMediaL1({ request, state, origin, userData, richMedia }),
  });

  const adapter = {
    id: 'jellyfin',
    label: 'Jellyfin Media Server API',
    buildAuthHeader: buildMediaBrowserAuthHeader,
    capabilities: JELLYFIN_CAPABILITIES,
    describeL0Capabilities: describeJellyfinL0Capabilities,
    toL0MediaEnvelope: (raw: Parameters<typeof toL0MediaEnvelope>[1]) =>
      toL0MediaEnvelope(origin, raw, { accessToken: state.accessToken, authHeader: buildMediaBrowserAuthHeader() }),
    toContractError: toJellyfinContractError,
    l1,
    ...createJellyfinAuthAndProfiles({ request, state, origin, fetchImpl }),
    catalog,
    userData,
    playback,
    ...ecosystem,
    richMedia,
    ...createJellyfinAdminAndMetadata({ request, state }),
    connectSocket(opts: {
      eventBus?: EventBus | null; webSocketFactory?: (url: string) => WebSocketLike; accessToken?: string;
      reconnectBaseMs?: number; reconnectMaxDelayMs?: number; jitterRatio?: number;
      maxReconnectAttempts?: number; onReconnect?: CreateJellyfinSocketClientOptions['onReconnect'];
    } = {}): JellyfinSocketClient {
      return createJellyfinSocketClient({
        serverUrl: origin, accessToken: opts.accessToken ?? state.accessToken ?? '', deviceId,
        ...(opts.eventBus !== undefined ? { eventBus: opts.eventBus } : {}),
        ...(opts.webSocketFactory !== undefined ? { webSocketFactory: opts.webSocketFactory } : {}),
        ...(opts.reconnectBaseMs !== undefined ? { reconnectBaseMs: opts.reconnectBaseMs } : {}),
        ...(opts.reconnectMaxDelayMs !== undefined ? { reconnectMaxDelayMs: opts.reconnectMaxDelayMs } : {}),
        ...(opts.jitterRatio !== undefined ? { jitterRatio: opts.jitterRatio } : {}),
        ...(opts.maxReconnectAttempts !== undefined ? { maxReconnectAttempts: opts.maxReconnectAttempts } : {}),
        ...(opts.onReconnect !== undefined ? { onReconnect: opts.onReconnect } : {}),
      });
    },
  };

  return assertMediaBackendContract(adapter);
};
