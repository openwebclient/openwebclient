import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createDrmController } from '#playback-drm/createDrmController';
import type { DrmKeySessionLike } from '#playback-drm/types';

describe('createDrmController', () => {
  it('negotiates fallback key systems and selects configured robustness', async () => {
    const eventBus = createEventBus();
    const events: string[] = [];
    eventBus.on('drm:system-selected', (ev) => {
      const keySystem = ev && typeof ev === 'object' ? Reflect.get(ev, 'keySystem') : undefined;
      if (typeof keySystem === 'string') events.push(keySystem);
    });

    const sut = createDrmController({
      deviceContext: {
        playbackProfile: {
          maxBitrateKbps: 6000,
          bufferGoalSec: 15,
          gapJumpToleranceSec: 0.8,
          lowMemoryMode: true,
          reduceVideoMemory: true,
          legacyDeviceCompatibility: false,
          adVideoFormats: ['video/mp4'],
          adVideoMaxResolution: 1080,
          adVideoMaxBitrate: 4000,
          drmSystems: ['com.microsoft.playready', 'com.widevine.alpha'],
        },
      },
      eventBus,
      navigatorImpl: {
        requestMediaKeySystemAccess: async (system) => {
          if (system === 'com.widevine.alpha') {
            return {
              createMediaKeys: async () => ({
                createSession: () => {
                  throw new Error('unused in probe test');
                },
              }),
            };
          }
          throw new Error('unsupported');
        },
      },
    });

    const negotiated = await sut.probeSupportedKeySystem({
      preferredSystems: ['com.microsoft.playready', 'com.widevine.alpha'],
    });
    assert.equal(negotiated.supported, true);
    assert.equal(negotiated.keySystem, 'com.widevine.alpha');
    assert.deepEqual(events, ['com.widevine.alpha']);

    const emptyProbe = await sut.probeSupportedKeySystem({ preferredSystems: ['  '] });
    assert.equal(emptyProbe.supported, false);
    assert.equal(sut.getActiveKeySystem(), null);
  });

  it('reports EME unavailability and surfaces HDCP output-restricted, expired, and HTTP license errors', async () => {
    const noEme = createDrmController({ navigatorImpl: null });
    const res = await noEme.probeSupportedKeySystem();
    assert.equal(res.supported, false);

    const stubVideo = () => ({ src: '', currentTime: 0, duration: 0, playbackRate: 1 });
    await assert.rejects(() => noEme.attachToVideo(stubVideo()), /setMediaKeys/);
    await assert.rejects(
      () => noEme.attachToVideo({ ...stubVideo(), setMediaKeys: async () => {} }),
      /EME API unavailable/,
    );

    const bus = createEventBus();
    const drmEvents: Array<[string, unknown]> = [];
    bus.on('drm:error', (d) =>
      drmEvents.push(['err', d && typeof d === 'object' ? Reflect.get(d, 'code') : undefined]),
    );
    bus.on('drm:key-status', (d) =>
      drmEvents.push(['status', d && typeof d === 'object' ? Reflect.get(d, 'statuses') : undefined]),
    );

    const sessionListeners = new Map<string, (ev: { message?: ArrayBuffer }) => unknown>();
    let currentStatuses = ['usable'];
    const mockSession: DrmKeySessionLike = {
      keyStatuses: { forEach: (cb: (status: string) => void) => currentStatuses.forEach(cb) },
      addEventListener: (t: string, fn: (ev: { message?: ArrayBuffer }) => void) => { sessionListeners.set(t, fn); },
      generateRequest: async () => {},
      update: async () => {},
      close: async () => {},
    };
    const videoListeners = new Map<string, (ev: unknown) => void>();
    const video = {
      ...stubVideo(),
      setMediaKeys: async () => {},
      addEventListener: (t: string, fn: (ev: unknown) => void) => { videoListeners.set(t, fn); },
      removeEventListener: (t: string) => { videoListeners.delete(t); },
    };

    const drm = createDrmController({
      eventBus: bus,
      navigatorImpl: {
        requestMediaKeySystemAccess: async () => ({
          createMediaKeys: async () => ({ createSession: () => mockSession }),
        }),
      },
      fetchImpl: async () => ({ ok: false, status: 403, arrayBuffer: async () => new ArrayBuffer(0) }),
    });

    const handle = await drm.attachToVideo(video, {
      licenseUrl: 'https://drm.example/lic',
      initData: new Uint8Array([1, 2, 3]),
    });
    assert.equal(drm.getActiveKeySystem(), 'com.widevine.alpha');

    await sessionListeners.get('message')?.({ message: new ArrayBuffer(4) });
    sessionListeners.get('keystatuseschange')?.({});
    currentStatuses = ['output-restricted'];
    sessionListeners.get('keystatuseschange')?.({});
    currentStatuses = ['expired'];
    sessionListeners.get('keystatuseschange')?.({});

    videoListeners.get('encrypted')?.({ initDataType: 'cenc', initData: new Uint8Array([9]) });
    await handle.dispose();
    await handle.dispose();
    await assert.rejects(() => handle.openSession('cenc', new Uint8Array([1])), /already disposed/);

    assert.ok(drmEvents.some((e) => e[0] === 'err' && e[1] === 'DRM_LICENSE_HTTP_403'));
    assert.ok(drmEvents.some((e) => e[0] === 'err' && e[1] === 'DRM_OUTPUT_RESTRICTED'));
    assert.ok(drmEvents.some((e) => e[0] === 'err' && e[1] === 'DRM_LICENSE_EXPIRED'));
    assert.ok(drmEvents.some((e) => e[0] === 'status' && Array.isArray(e[1]) && e[1][0] === 'usable'));
  });
});
