import type {
  DrmConfigInput,
  ShakaAudioTrackLike,
  ShakaModuleLike,
  ShakaPlayerConstructorLike,
  ShakaPlayerInstanceLike,
  ShakaTextTrackLike,
} from '@openwebclient/data-types';
import type { VideoCapabilityProfile } from '@openwebclient/data-types/device';

export type {
  ShakaAudioTrackLike,
  ShakaModuleLike,
  ShakaPlayerConstructorLike,
  ShakaPlayerInstanceLike,
  ShakaTextTrackLike,
};

/** Normalized Shaka Player ABR, streaming buffer, retry, and DRM license configuration. */
export interface ShakaConfig extends Record<string, unknown> {
  abr: { enabled: boolean; restrictions: { maxBandwidth: number } };
  manifest?: {
    retryParameters: { maxAttempts: number; baseDelay: number; backoffFactor: number };
  };
  streaming: {
    bufferingGoal: number;
    rebufferingGoal: number;
    bufferBehind: number;
    safeSeekOffset: number;
    gapDetectionThreshold: number;
    retryParameters: { maxAttempts: number; baseDelay: number; backoffFactor: number };
  };
  drm?: { servers: Record<string, string> };
}

export const buildShakaConfig = (
  profile: Partial<VideoCapabilityProfile> = {},
  drm: DrmConfigInput | null = null,
): ShakaConfig => {
  const maxBitrateKbps = profile?.maxBitrateKbps || 12000;
  const bufferGoalSec = profile?.bufferGoalSec || 20;
  const gapTolSec = profile?.gapJumpToleranceSec ?? 0.5;
  const lowMemory = Boolean(profile?.lowMemoryMode);

  const retryParameters = {
    maxAttempts: lowMemory ? 4 : 3,
    baseDelay: 500,
    backoffFactor: 2,
  };

  const config: ShakaConfig = {
    abr: {
      enabled: true,
      restrictions: { maxBandwidth: maxBitrateKbps * 1000 },
    },
    manifest: { retryParameters },
    streaming: {
      bufferingGoal: bufferGoalSec,
      rebufferingGoal: lowMemory ? 2 : 3,
      bufferBehind: lowMemory ? 12 : 30,
      safeSeekOffset: 5,
      gapDetectionThreshold: gapTolSec,
      retryParameters,
    },
  };

  if (drm && typeof drm === 'object') {
    const servers: Record<string, string> = {};
    if (drm.widevineUrl) servers['com.widevine.alpha'] = drm.widevineUrl;
    if (drm.playreadyUrl) servers['com.microsoft.playready'] = drm.playreadyUrl;
    if (drm.fairplayUrl) servers['com.apple.fps.1_0'] = drm.fairplayUrl;
    if (drm.servers && typeof drm.servers === 'object') {
      Object.assign(servers, drm.servers);
    }
    if (Object.keys(servers).length > 0) {
      config.drm = { servers };
    }
  }

  return config;
};

const isShakaModuleLike = (value: unknown): value is ShakaModuleLike => {
  return Boolean(value && typeof value === 'object' && 'Player' in value && typeof value.Player === 'function');
};

export const resolveShakaModule = async (explicitModule: ShakaModuleLike | null = null): Promise<ShakaModuleLike | null> => {
  if (explicitModule) return explicitModule;

  const globalShaka = typeof globalThis !== 'undefined' ? Reflect.get(globalThis, 'shaka') : undefined;
  if (isShakaModuleLike(globalShaka)) return globalShaka;

  try {
    const moduleName = 'shaka-player';
    const imported: unknown = await import(moduleName);
    const defaultExport = imported && typeof imported === 'object' ? Reflect.get(imported, 'default') : undefined;
    const candidate = defaultExport ?? imported;
    if (isShakaModuleLike(candidate)) return candidate;
  } catch {
    /* rfc-allow RFC-001-NO-EMPTY-CATCH: Caller falls back cleanly when Shaka is not installed in bare mode */
    return null;
  }
  return null;
};
