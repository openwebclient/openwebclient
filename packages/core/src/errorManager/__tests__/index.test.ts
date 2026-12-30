import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createDefaultClientState, createReactiveStore } from '#core/store/index';
import {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ClientError,
  ErrorCategories,
  createBusinessRestrictionError,
  createErrorManager,
  getRouteErrorPrefix,
} from '#core/errorManager/index';

describe('createErrorManager', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let store: ReturnType<typeof createReactiveStore>;
  let sut: ReturnType<typeof createErrorManager>;

  beforeEach(() => {
    eventBus = createEventBus();
    store = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
    sut = createErrorManager({ eventBus, store });
  });

  it('should separate business restrictions from technical alerts and attach route prefix', () => {
    const reportedEvents: unknown[] = [];
    const businessEvents: unknown[] = [];
    eventBus.on('error:reported', (ev) => reportedEvents.push(ev));
    eventBus.on('error:business-restriction', (ev) => businessEvents.push(ev));

    const bizErr = createBusinessRestrictionError({
      code: BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED,
      message: 'Too many active streams',
      routePath: '/watch/ep-1',
    });
    const normalizedBiz = sut.report(bizErr);
    assert.ok(normalizedBiz);
    assert.equal(normalizedBiz.code, BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED);
    assert.equal(normalizedBiz.routePrefix, getRouteErrorPrefix('/watch/ep-1'));
    assert.equal(normalizedBiz.shouldAlertTechnicalOps, false);
    assert.equal(businessEvents.length, 1);

    const techErr = Reflect.construct(ClientError, [
      {
        code: AppErrorCodes.PLAY_STREAM_ERROR,
        category: ErrorCategories.NETWORK,
        message: 'Network disconnected',
        recoverable: true,
      },
    ]);
    const normalizedTech = sut.report(techErr);
    assert.ok(normalizedTech);
    assert.equal(normalizedTech.shouldAlertTechnicalOps, true);
    assert.equal(reportedEvents.length, 2);

    const activeErr = store.getState()['activeError'];
    assert.ok(activeErr && typeof activeErr === 'object');
    assert.equal(Reflect.get(activeErr, 'code'), AppErrorCodes.PLAY_STREAM_ERROR);

    sut.clear();
    assert.equal(store.getState()['activeError'], null);
  });

  it('emits correlated events to ErrorTelemetryPort with 1:1 correlationId parity', () => {
    const emitted: Array<{ correlationId: string; errorCode: string; routePath: string }> = [];
    const manager = createErrorManager({
      getCurrentRoute: () => '/player/item-42',
      telemetryPort: {
        emitError(ev) {
          emitted.push({ correlationId: ev.correlationId, errorCode: ev.errorCode, routePath: ev.routePath });
        },
      },
    });

    const normalized = manager.report(new ClientError({ code: 'ERR-NET-001', category: 'network', message: 'Offline' }));
    assert.ok(normalized?.correlationId);
    assert.equal(emitted.length, 1);
    assert.equal(emitted[0]?.correlationId, normalized.correlationId);
    assert.equal(emitted[0]?.errorCode, 'ERR-NET-001');
    assert.equal(emitted[0]?.routePath, '/player/item-42');
  });
});
