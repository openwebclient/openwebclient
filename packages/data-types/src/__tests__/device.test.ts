import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DeviceContext, VideoCapabilityProfile } from '../device/index.ts';

describe('@openwebclient/data-types/device', () => {
  it('should define pure DeviceContext and VideoCapabilityProfile structural contracts', () => {
    const profile: VideoCapabilityProfile = {
      maxBitrateKbps: 15000,
      bufferGoalSec: 20,
      gapJumpToleranceSec: 0.5,
      lowMemoryMode: false,
      reduceVideoMemory: false,
      legacyDeviceCompatibility: false,
      adVideoFormats: ['video/mp4'],
      adVideoMaxResolution: 1080,
      adVideoMaxBitrate: 5000,
      drmSystems: ['com.widevine.alpha'],
    };

    const ctx: DeviceContext = {
      id: 'desktop-web',
      targetId: 'desktop-web',
      deployedInstance: 'desktop-web',
      label: 'Desktop',
      manufacturer: 'Generic',
      model: 'Browser',
      type: 'browser',
      version: '1.0',
      clientClass: 'browser',
      currentWebAPI: 'html5',
      packagedRuntime: false,
      inputModalities: ['pointer', 'keyboard'],
      supportsPointer: true,
      supportsTouch: false,
      supportsGamepad: false,
      requiresVirtualKeyboard: false,
      isNativeKeyboardPresent: true,
      isTTSEnabled: false,
      isAnOldDevice: false,
      safeAreaInsetPx: 0,
      screenWidth: 1920,
      screenHeight: 1080,
      DRMs: ['com.widevine.alpha'],
      widevineCert: null,
      videoCapabilityProfile: profile,
      playbackProfile: profile,
      exitAppCallback: () => ({ exited: false, reason: 'browser' }),
      onLoggedInCallback: () => {},
      onLoggedOutCallback: () => {},
      keepScreenAwakeCallback: () => () => {},
      speakUsingTTS: () => {},
      loadDeviceScripts: async () => {},
      lifecycle: {
        exitApp: () => ({ exited: false, reason: 'browser' }),
        keepScreenAwake: () => () => {},
        isOnline: () => true,
      },
    };

    assert.equal(ctx.targetId, 'desktop-web');
    assert.equal(ctx.videoCapabilityProfile.maxBitrateKbps, 15000);
  });
});
