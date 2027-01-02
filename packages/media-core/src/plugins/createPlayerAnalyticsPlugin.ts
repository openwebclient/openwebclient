import { PLAYBACK_BUS_EVENT } from './playbackBusEvents.ts';
import type {
  PluginDescriptor,
  PluginInstallContext,
  Unsubscribe,
} from '@openwebclient/core/types';

/** Configuration injecting the analytics sink callback for playback lifecycle events. */
export interface PlayerAnalyticsPluginConfig {
  track(eventName: string, payload: unknown): void;
}

export const createPlayerAnalyticsPlugin = (
  config: PlayerAnalyticsPluginConfig,
): PluginDescriptor => {
  if (!config || typeof config.track !== 'function') {
    throw new TypeError(
      'createPlayerAnalyticsPlugin: config must contain track function',
    );
  }

  let unsubscribers: Unsubscribe[] = [];

  return Object.freeze({
    name: 'player-analytics',

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
      if (!eventBus) return;

      const events = [
        PLAYBACK_BUS_EVENT.LOADED,
        'playback:play',
        'playback:pause',
        'playback:skip',
        'playback:heartbeat',
        PLAYBACK_BUS_EVENT.ENDED,
        PLAYBACK_BUS_EVENT.STOPPED,
        'playback:error',
        'playback:concurrency-limit',
        'playback:audio-change',
        'playback:subtitle-change',
        'playback:rate-change',
        'playback:ad-start',
        'playback:ad-end',
        'ads:impression',
        'ads:firstQuartile',
        'ads:midpoint',
        'ads:thirdQuartile',
        'ads:complete',
        'ads:pod-complete',
        'drm:system-selected',
        'drm:license-updated',
        'drm:error',
      ];

      for (const eventName of events) {
        unsubscribers.push(
          eventBus.on(eventName, (payload) => {
            try {
              config.track(eventName, payload);
            } catch (error: unknown) {
              console.warn(`player-analytics track failed for ${eventName}:`, error);
            }
          }),
        );
      }
    },

    destroy() {
      for (const unsub of unsubscribers) {
        if (typeof unsub === 'function') unsub();
      }
      unsubscribers = [];
    },
  });
};
