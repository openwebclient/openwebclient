import { CORE_EVENT_CHANNELS } from '../eventChannels.ts';
import type {
  PluginDescriptor,
  PluginInstallContext,
  RouteState,
  Unsubscribe,
} from '../types.ts';

const ANALYTICS_TRACK_EVENTS = /*#__PURE__*/ Object.freeze({
  NAVIGATION_SCREEN_VIEW: 'navigation:screen_view',
  SETTINGS_LOCALE_CHANGE: 'settings:locale_change',
  INPUT_MODE_CHANGE: 'input:mode_change',
} as const);

/** Configuration providing the analytics `track` sink for `createAppAnalyticsPlugin`. */
export interface AppAnalyticsPluginConfig {
  track(eventName: string, payload: Record<string, unknown>): void;
}

/**
 * Self-registering application-level analytics plugin (RFC-001 §4.3–§4.4).
 * Automatically captures screen views, locale switches, error lifecycle,
 * feature flag mutations, and input modality shifts from the shared EventBus.
 */
export const createAppAnalyticsPlugin = (config: AppAnalyticsPluginConfig): PluginDescriptor => {
  if (!config || typeof config.track !== 'function') {
    throw new TypeError(
      'createAppAnalyticsPlugin: config must contain track function',
    );
  }

  let unsubscribers: Unsubscribe[] = [];

  const safeTrack = (eventName: string, payload: Record<string, unknown>): void => {
    try {
      config.track(eventName, payload);
    } catch (error: unknown) {
      console.warn(`app-analytics track failed for ${eventName}:`, error);
    }
  };

  return Object.freeze({
    name: 'app-analytics',

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
      if (!eventBus) return;
      unsubscribers.push(
        eventBus.on<RouteState>(CORE_EVENT_CHANNELS.ROUTER_CHANGE, (route) => {
          safeTrack(ANALYTICS_TRACK_EVENTS.NAVIGATION_SCREEN_VIEW, {
            path: route?.path ?? '/',
            view: route?.matched?.view ?? 'unknown',
            params: route?.params ?? {},
          });
        }),
        eventBus.on<{ locale?: string; dir?: string }>(CORE_EVENT_CHANNELS.I18N_CHANGE, (payload) => {
          safeTrack(ANALYTICS_TRACK_EVENTS.SETTINGS_LOCALE_CHANGE, {
            locale: payload?.locale,
            dir: payload?.dir,
          });
        }),
        eventBus.on<{ code?: string; category?: string; retryable?: boolean }>(
          CORE_EVENT_CHANNELS.ERROR_REPORTED,
          (err) => {
            safeTrack(CORE_EVENT_CHANNELS.ERROR_REPORTED, {
              code: err?.code,
              category: err?.category,
              retryable: Boolean(err?.retryable),
            });
          },
        ),
        eventBus.on(CORE_EVENT_CHANNELS.ERROR_CLEARED, () => {
          safeTrack(CORE_EVENT_CHANNELS.ERROR_CLEARED, {});
        }),
        eventBus.on<{ flagName?: string; value?: unknown }>(CORE_EVENT_CHANNELS.FLAGS_UPDATED, (payload) => {
          safeTrack(CORE_EVENT_CHANNELS.FLAGS_UPDATED, {
            flagName: payload?.flagName,
            value: payload?.value,
          });
        }),
        eventBus.on<{ mode?: string; previous?: string }>(CORE_EVENT_CHANNELS.INPUT_MODE_CHANGE, (payload) => {
          safeTrack(ANALYTICS_TRACK_EVENTS.INPUT_MODE_CHANGE, {
            mode: payload?.mode,
            previous: payload?.previous,
          });
        }),
      );
    },

    destroy() {
      for (const unsub of unsubscribers) {
        if (typeof unsub === 'function') unsub();
      }
      unsubscribers = [];
    },
  });
};
