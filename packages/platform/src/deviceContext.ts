import { isPackagedAppRuntime } from '@build-once-spa/runtime-base-path';
import {
  CLIENT_CLASSES,
  DEVICE_CONTEXT_GETTERS,
  DeployedDeviceKey,
  PLATFORM_PROFILES,
  resolveDeviceContextKey,
} from '@openwebclient/device-profiles';
import type {
  DeviceContext,
  DeviceContextOptions,
  DeviceDetectionProbe,
  DeviceLifecycleHooks,
  RuntimeGlobalLike,
  VideoCapabilityProfile,
} from '@openwebclient/data-types/device';

export { CLIENT_CLASSES, PLATFORM_PROFILES };

const isKnownDeviceTarget = (key: string): key is keyof typeof DEVICE_CONTEXT_GETTERS => {
  return Object.prototype.hasOwnProperty.call(DEVICE_CONTEXT_GETTERS, key);
};

export const detectTargetPlatform = ({
  userAgent = '',
  maxTouchPoints = 0,
  runtimeGlobal,
  deployedDeviceKey = '',
}: DeviceDetectionProbe = {}): string => {
  return resolveDeviceContextKey({
    deployedDeviceKey,
    userAgent,
    maxTouchPoints,
    ...(runtimeGlobal !== undefined ? { runtimeGlobal } : {}),
  });
};

/** Dependency-injection options for composing a `DeviceContext` with probe or lifecycle overrides. */
export interface CreateDeviceContextOptions {
  targetId?: string;
  overrides?: Partial<DeviceContext> & {
    videoCapabilityProfile?: Partial<VideoCapabilityProfile>;
    playbackProfile?: Partial<VideoCapabilityProfile>;
  };
  runtimeGlobal?: RuntimeGlobalLike | null;
  lifecycle?: Partial<DeviceLifecycleHooks>;
  userAgent?: string;
  maxTouchPoints?: number;
}

/**
 * Dependency-inversion capability contract (`DeviceContext`).
 * Composes canonical per-platform adapters (`supportedDevices/<platform>`) over
 * `initialDeviceInfoState.deviceContext` safe fallbacks (RFC-001 §6.1).
 */
export const createDeviceContext = ({
  targetId,
  overrides = {},
  runtimeGlobal,
  lifecycle = {},
  userAgent = '',
  maxTouchPoints = 0,
}: CreateDeviceContextOptions = {}): DeviceContext => {
  const resolvedTarget =
    targetId ||
    detectTargetPlatform({
      userAgent,
      maxTouchPoints,
      ...(runtimeGlobal !== undefined ? { runtimeGlobal } : {}),
    });

  const getter = isKnownDeviceTarget(resolvedTarget)
    ? DEVICE_CONTEXT_GETTERS[resolvedTarget]
    : DEVICE_CONTEXT_GETTERS[DeployedDeviceKey.DESKTOP_WEB];
  const ctxOpts: DeviceContextOptions = {
    userAgent,
    ...(runtimeGlobal !== undefined ? { runtimeGlobal } : {}),
  };

  const baseProfile = getter(ctxOpts);
  const packagedRuntime = isPackagedAppRuntime(
    runtimeGlobal ? { runtimeGlobal } : {},
  );

  const mergedPlayback: VideoCapabilityProfile = Object.freeze({
    ...(baseProfile.videoCapabilityProfile || baseProfile.playbackProfile),
    ...(overrides.videoCapabilityProfile || {}),
    ...(overrides.playbackProfile || {}),
  });

  const resolvedExitApp = lifecycle.exitApp || baseProfile.exitAppCallback;
  const resolvedKeepAwake =
    lifecycle.keepScreenAwake || baseProfile.keepScreenAwakeCallback;
  const resolvedIsOnline =
    lifecycle.isOnline || baseProfile.lifecycle.isOnline;

  return Object.freeze({
    ...baseProfile,
    ...overrides,
    targetId: resolvedTarget,
    deployedInstance: resolvedTarget,
    packagedRuntime,
    videoCapabilityProfile: mergedPlayback,
    playbackProfile: mergedPlayback,
    exitAppCallback: resolvedExitApp,
    keepScreenAwakeCallback: resolvedKeepAwake,
    lifecycle: Object.freeze({
      exitApp: resolvedExitApp,
      keepScreenAwake: resolvedKeepAwake,
      isOnline: resolvedIsOnline,
    }),
  });
};
