import type { SkipSegment } from '@openwebclient/data-types/media';
import type {
  PluginDescriptor,
  PluginInstallContext,
  Unsubscribe,
} from '@openwebclient/core/types';
import { PLAYBACK_BUS_EVENT } from './playbackBusEvents.ts';

/** Configuration providing the backend fetcher for intro/outro skip segments. */
export interface SkipCuesPluginConfig {
  fetchSkipCues(contentId: string): Promise<SkipSegment[] | unknown>;
}

/** Minimal loaded media descriptor supplying item ID and total duration in seconds. */
export interface SkipCuesContentLike {
  id?: string;
  durationSec?: number;
}

/** Lifecycle plugin fetching and caching validated skip segments for active content. */
export interface SkipCuesPlugin extends PluginDescriptor {
  loadSkipCues(content: SkipCuesContentLike | null | undefined, isEnabled?: boolean): Promise<SkipSegment[] | null | undefined>;
  getSkipCues(): SkipSegment[] | null | undefined;
}

const isSkipSegment = (value: unknown): value is SkipSegment => {
  if (!value || typeof value !== 'object') return false;
  const start = Reflect.get(value, 'startSec');
  const end = Reflect.get(value, 'endSec');
  const label = Reflect.get(value, 'label');
  return typeof label === 'string' && typeof start === 'number' && Number.isFinite(start) && typeof end === 'number' && Number.isFinite(end);
};

export const createSkipCuesPlugin = (config: SkipCuesPluginConfig): SkipCuesPlugin => {
  if (!config || typeof config.fetchSkipCues !== 'function') {
    throw new TypeError(
      'createSkipCuesPlugin: config must contain fetchSkipCues function',
    );
  }

  let skipCues: SkipSegment[] | null | undefined = undefined;
  let unsubscribers: Unsubscribe[] = [];

  const loadSkipCues = async (
    content: SkipCuesContentLike | null | undefined,
    isEnabled = true,
  ): Promise<SkipSegment[] | null | undefined> => {
    if (isEnabled === false) {
      skipCues = [];
      return skipCues;
    }
    if (!content?.id) {
      return skipCues;
    }

    try {
      const response = await config.fetchSkipCues(content.id);
      const duration =
        typeof content.durationSec === 'number' && Number.isFinite(content.durationSec)
          ? content.durationSec
          : Infinity;

      skipCues = Array.isArray(response)
        ? response.filter((cue): cue is SkipSegment => isSkipSegment(cue) && cue.endSec < duration)
        : [];

      return skipCues;
    } catch {
      skipCues = null;
      return skipCues;
    }
  };

  return Object.freeze({
    name: 'skip-cues',
    loadSkipCues,
    getSkipCues: () => skipCues,

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
      if (!eventBus) return;
      unsubscribers.push(
        eventBus.on<{ content?: SkipCuesContentLike; skipCuesEnabled?: boolean } & SkipCuesContentLike>(
          PLAYBACK_BUS_EVENT.LOADED,
          (ev) => {
            void loadSkipCues(ev?.content ?? ev, ev?.skipCuesEnabled !== false);
          },
        ),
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
