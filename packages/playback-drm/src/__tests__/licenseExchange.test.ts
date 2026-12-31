import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import {
  createCodedError,
  detectClockSkewMs,
  emitDrmKeyStatuses,
  exchangeDrmLicense,
  isDrmBufferSource,
  raceBoundedTeardown,
  readDrmErrorDetail,
} from '#playback-drm/licenseExchange';

describe('drm/licenseExchange', () => {
  it('detects clock skew, exchanges licenses, emits key-status events, and bounds teardown', async () => {
    const now = Date.UTC(2026, 11, 27, 12, 0, 0);
    assert.equal(detectClockSkewMs(new Date(now + 120_000).toUTCString(), now).skewed, true);
    assert.equal(detectClockSkewMs(new Date(now + 5_000).toUTCString(), now).skewed, false);

    assert.equal(isDrmBufferSource(new Uint8Array([1, 2])), true);
    assert.equal(isDrmBufferSource('nope'), false);

    const err = createCodedError('Forbidden', 'DRM_LICENSE_HTTP_403');
    assert.deepEqual(readDrmErrorDetail(err, 'FALLBACK'), { code: 'DRM_LICENSE_HTTP_403', message: 'Forbidden' });

    const bus = createEventBus();
    const events: string[] = [];
    bus.on('drm:clock-skew-detected', () => events.push('skew'));
    bus.on('drm:license-updated', () => events.push('updated'));
    bus.on('drm:error', () => events.push('error'));

    let updated = false;
    await exchangeDrmLicense({
      session: {
        addEventListener() {},
        generateRequest: async () => {},
        update: async () => { updated = true; },
        close: async () => {},
      },
      messagePayload: new ArrayBuffer(4),
      licenseUrl: 'https://drm.example/license',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: (h) => (h === 'date' ? new Date(Date.now() + 180_000).toUTCString() : null) },
        arrayBuffer: async () => new ArrayBuffer(8),
      }),
      activeKeySystem: 'com.widevine.alpha',
      eventBus: bus,
    });
    assert.equal(updated, true);

    emitDrmKeyStatuses({
      session: {
        keyStatuses: { forEach: (cb) => cb('output-restricted') },
        addEventListener() {},
        generateRequest: async () => {},
        update: async () => {},
        close: async () => {},
      },
      activeKeySystem: 'com.widevine.alpha',
      eventBus: bus,
    });
    emitDrmKeyStatuses({
      session: {
        keyStatuses: { forEach: (cb) => cb('internal-error') },
        addEventListener() {},
        generateRequest: async () => {},
        update: async () => {},
        close: async () => {},
      },
      activeKeySystem: 'com.widevine.alpha',
      eventBus: bus,
    });
    assert.deepEqual(events, ['skew', 'updated', 'error', 'error']);

    assert.deepEqual(detectClockSkewMs('not-a-date', now), { skewed: false, skewMs: 0 });
    assert.deepEqual(detectClockSkewMs(null, now), { skewed: false, skewMs: 0 });

    await assert.rejects(
      () =>
        exchangeDrmLicense({
          session: { addEventListener() {}, generateRequest: async () => {}, update: async () => {} },
          messagePayload: new ArrayBuffer(2),
          licenseUrl: 'https://drm.example/license',
          fetchImpl: async () => ({
            ok: false,
            status: 403,
            headers: { get: (h) => (h === 'date' ? new Date(Date.now() - 240_000).toUTCString() : null) },
            arrayBuffer: async () => new ArrayBuffer(0),
          }),
          activeKeySystem: 'com.widevine.alpha',
          eventBus: bus,
        }),
      /DRM license request failed \(403\)/,
    );
    assert.equal(events.filter((e) => e === 'skew').length, 2);

    await raceBoundedTeardown(new Promise(() => {}), 5);
    await raceBoundedTeardown(Promise.reject(new Error('ignore')), 0);
  });
});
