import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createPluginRegistry } from '#core/pluginRegistry';
import { createAppAnalyticsPlugin } from '#core/telemetry/createAppAnalyticsPlugin';

describe('createAppAnalyticsPlugin', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let tracked: Array<{ name: string; payload: unknown }>;
  let registry: ReturnType<typeof createPluginRegistry>;

  beforeEach(() => {
    eventBus = createEventBus();
    tracked = [];
    registry = createPluginRegistry({ eventBus });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it('should throw TypeError when track callback is missing', () => {
    assert.throws(() => Reflect.apply(createAppAnalyticsPlugin, undefined, [{}]), TypeError);
  });

  it('should track screen views, locale shifts, errors, flags, and input mode changes until destroyed', () => {
    registry.register(
      createAppAnalyticsPlugin({
        track: (name, payload) => tracked.push({ name, payload }),
      }),
    );

    eventBus.emit('router:change', { path: '/browse', matched: { view: 'browse' }, params: {} });
    eventBus.emit('i18n:change', { locale: 'ar-SA', dir: 'rtl' });
    eventBus.emit('error:reported', { code: 'ERR_NET', category: 'network', retryable: true });
    eventBus.emit('error:cleared', {});
    eventBus.emit('flags:updated', { flagName: 'skipIntro', value: false });
    eventBus.emit('input:mode-change', { mode: 'gamepad', previous: 'pointer' });

    assert.deepEqual(
      tracked.map((t) => t.name),
      [
        'navigation:screen_view',
        'settings:locale_change',
        'error:reported',
        'error:cleared',
        'flags:updated',
        'input:mode_change',
      ],
    );

    registry.destroyAll();
    eventBus.emit('router:change', { path: '/after', matched: { view: 'home' } });
    assert.equal(tracked.length, 6);
  });

  it('should isolate track() exceptions with console.warn', () => {
    const warnSpy = mock.method(console, 'warn', () => {});
    registry.register(
      createAppAnalyticsPlugin({
        track: () => {
          throw new Error('analytics sink down');
        },
      }),
    );

    eventBus.emit('router:change', { path: '/search', matched: { view: 'search' } });
    assert.equal(warnSpy.mock.callCount(), 1);
  });
});
