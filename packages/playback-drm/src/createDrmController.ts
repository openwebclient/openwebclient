import type { EventBus } from '@openwebclient/data-types/runtime';
import type { DeviceContext } from '@openwebclient/data-types/device';
import type { VideoElementLike } from '@openwebclient/data-types/player';
import {
  DRM_ERROR_CODES,
  DRM_KEY_SYSTEMS,
  createCodedError,
  emitDrmKeyStatuses,
  exchangeDrmLicense,
  isDrmBufferSource,
  raceBoundedTeardown,
  readDrmErrorDetail,
  resolveDefaultDrmFetch,
  resolveDefaultDrmNavigator,
  type DrmFetchLike,
  type DrmKeySessionLike,
  type DrmNavigatorLike,
} from './licenseExchange.ts';

export type { DrmNavigatorLike } from './licenseExchange.ts';

export const createDrmController = ({
  deviceContext = null,
  navigatorImpl = resolveDefaultDrmNavigator(),
  fetchImpl = resolveDefaultDrmFetch(),
  eventBus = null,
  closeTimeoutMs = 1500,
}: {
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  navigatorImpl?: DrmNavigatorLike | null;
  fetchImpl?: DrmFetchLike | null;
  eventBus?: EventBus | null;
  closeTimeoutMs?: number;
} = {}) => {
  let activeKeySystem: string | null = null;
  const activeSessions = new Set<DrmKeySessionLike>();

  const probeSupportedKeySystem = async ({
    preferredSystems = deviceContext?.playbackProfile?.drmSystems || [DRM_KEY_SYSTEMS.WIDEVINE],
    videoContentType = 'video/mp4; codecs="avc1.640028"',
    audioContentType = 'audio/mp4; codecs="mp4a.40.2"',
    robustness = deviceContext?.playbackProfile?.lowMemoryMode ? 'SW_SECURE_CRYPTO' : 'SW_SECURE_DECODE',
  }: {
    preferredSystems?: readonly string[];
    videoContentType?: string;
    audioContentType?: string;
    robustness?: string;
  } = {}) => {
    activeKeySystem = null;
    if (!navigatorImpl || typeof navigatorImpl.requestMediaKeySystemAccess !== 'function') {
      return { supported: false, keySystem: null, access: null, reason: 'EME API unavailable' };
    }
    const candidates = preferredSystems.map((s) => s.trim()).filter(Boolean);
    const config: MediaKeySystemConfiguration[] = [{
      initDataTypes: ['cenc'],
      videoCapabilities: [{ contentType: videoContentType, robustness }],
      audioCapabilities: [{ contentType: audioContentType, robustness: 'SW_SECURE_CRYPTO' }],
    }];

    for (const system of candidates) {
      try {
        const access = await navigatorImpl.requestMediaKeySystemAccess(system, config);
        activeKeySystem = system;
        eventBus?.emit('drm:system-selected', { keySystem: system, robustness });
        return { supported: true, keySystem: system, access };
      } catch {
        /* rfc-allow RFC-001-NO-EMPTY-CATCH: Try next candidate DRM key system */
        continue;
      }
    }
    return { supported: false, keySystem: null, access: null, reason: 'No matching DRM key system supported' };
  };

  const attachToVideo = async (
    videoElement: VideoElementLike,
    {
      licenseUrl, licenseHeaders = {}, initDataType = 'cenc', initData = null,
    }: { licenseUrl?: string; licenseHeaders?: Record<string, string>; initDataType?: string; initData?: BufferSource | null } = {},
  ) => {
    if (!videoElement || typeof videoElement.setMediaKeys !== 'function') {
      throw new Error('DRM attach requires a media element supporting setMediaKeys().');
    }
    const probe = await probeSupportedKeySystem();
    if (!probe.supported || !probe.access) {
      throw createCodedError(probe.reason || 'DRM key system unsupported on this client', DRM_ERROR_CODES.UNSUPPORTED);
    }
    const mediaKeys = await probe.access.createMediaKeys();
    await videoElement.setMediaKeys(mediaKeys);
    let disposed = false;

    const openSession = async (type: string, data: BufferSource): Promise<DrmKeySessionLike> => {
      if (disposed) throw createCodedError('DRM controller already disposed', DRM_ERROR_CODES.SESSION_ERR);
      const session = mediaKeys.createSession();
      activeSessions.add(session);

      session.addEventListener?.('message', async (ev) => {
        if (disposed) return;
        try {
          await exchangeDrmLicense({
            session, messagePayload: ev.message,
            ...(licenseUrl !== undefined ? { licenseUrl } : {}),
            licenseHeaders, fetchImpl, activeKeySystem, eventBus,
          });
        } catch (err: unknown) {
          eventBus?.emit('drm:error', readDrmErrorDetail(err, DRM_ERROR_CODES.LICENSE_ERR));
        }
      });

      session.addEventListener?.('keystatuseschange', () => {
        if (!disposed) emitDrmKeyStatuses({ session, activeKeySystem, eventBus });
      });
      await session.generateRequest(type, data);
      return session;
    };

    const onEncrypted = (rawEv: unknown): void => {
      if (disposed || !rawEv || typeof rawEv !== 'object') return;
      const rawInitData = Reflect.get(rawEv, 'initData');
      if (!isDrmBufferSource(rawInitData)) return;
      const rawType = Reflect.get(rawEv, 'initDataType');
      openSession(typeof rawType === 'string' && rawType ? rawType : initDataType, rawInitData).catch((err: unknown) => {
        if (!disposed) eventBus?.emit('drm:error', readDrmErrorDetail(err, DRM_ERROR_CODES.SESSION_ERR));
      });
    };
    videoElement.addEventListener?.('encrypted', onEncrypted);
    if (initData) await openSession(initDataType, initData);

    return {
      keySystem: activeKeySystem,
      openSession,
      async dispose(): Promise<void> {
        if (disposed) return;
        disposed = true;
        videoElement.removeEventListener?.('encrypted', onEncrypted);

        const sessions = Array.from(activeSessions);
        activeSessions.clear();
        await Promise.allSettled(
          sessions.map((s) => (typeof s.close === 'function' ? raceBoundedTeardown(s.close(), closeTimeoutMs) : Promise.resolve())),
        );
        if (typeof videoElement.setMediaKeys === 'function') {
          await raceBoundedTeardown(videoElement.setMediaKeys(null), closeTimeoutMs);
        }
      },
    };
  };

  return Object.freeze({ getActiveKeySystem: () => activeKeySystem, probeSupportedKeySystem, attachToVideo });
};
