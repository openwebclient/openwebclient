import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createClientRouter } from '#core/router/createClientRouter';
import { createDeepLinkCoordinator } from '#core/router/deepLinkCoordinator';

describe('createDeepLinkCoordinator', () => {
  it('should capture cold-start deep-links, intercept through auth/profile/maturity gates, and resume exact destination', () => {
    const bus = createEventBus();
    const events: Array<[string, unknown]> = [];
    const readTargetPath = (value: unknown): unknown =>
      value && typeof value === 'object' ? Reflect.get(value, 'targetPath') : undefined;
    bus.on('deeplink:captured', (e) => events.push(['captured', readTargetPath(e)]));
    bus.on('deeplink:resumed', (e) => events.push(['resumed', readTargetPath(e)]));

    const router = createClientRouter({
      routes: [
        { path: '/', view: 'home' },
        { path: '/auth', view: 'auth' },
        { path: '/profiles', view: 'profiles' },
        { path: '/tos', view: 'tos' },
        { path: '/watch/:id', view: 'player' },
      ],
      eventBus: bus,
      runtimeGlobal: { location: { protocol: 'https:', pathname: '/' } },
    });

    const coordinator = createDeepLinkCoordinator({ eventBus: bus });
    assert.equal(coordinator.capture('/auth'), null);
    assert.equal(coordinator.capture('/watch/ep-42?t=120')?.targetPath, '/watch/ep-42?t=120');

    assert.equal(
      coordinator.applyToRouter(router, { tosRequired: true, authenticated: false }),
      '/tos',
    );
    assert.equal(router.getCurrent().path, '/tos');

    assert.equal(
      coordinator.applyToRouter(router, { tosRequired: false, authenticated: false }),
      '/auth',
    );
    assert.equal(router.getCurrent().path, '/auth');

    assert.equal(
      coordinator.applyToRouter(router, {
        authenticated: true,
        profileSelected: true,
        requiresMaturity: true,
        maturityUnlocked: false,
      }),
      '/profiles?gate=maturity',
    );

    assert.equal(
      coordinator.applyToRouter(router, {
        authenticated: true,
        profileSelected: true,
        requiresMaturity: true,
        maturityUnlocked: true,
      }),
      '/watch/ep-42?t=120',
    );
    assert.equal(router.getCurrent().path, '/watch/ep-42');
    assert.equal(router.getCurrent().query['t'], '120');
    assert.equal(coordinator.getPending(), null);
    assert.deepEqual(events, [
      ['captured', '/watch/ep-42?t=120'],
      ['resumed', '/watch/ep-42?t=120'],
    ]);
  });
});
