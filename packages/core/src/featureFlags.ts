import { CORE_EVENT_CHANNELS } from './eventChannels.ts';
import type { EventBus, FeatureFlags } from './types.ts';

/** Layered default, platform, and runtime feature-flag overrides plus optional EventBus. */
export interface CreateFeatureFlagsOptions {
  defaults?: Record<string, unknown>;
  platformOverrides?: Record<string, unknown>;
  runtimeOverrides?: Record<string, unknown>;
  eventBus?: EventBus | null;
}

export const createFeatureFlags = ({
  defaults = {},
  platformOverrides = {},
  runtimeOverrides = {},
  eventBus = null,
}: CreateFeatureFlagsOptions = {}): FeatureFlags => {
  const flags: Record<string, unknown> = {
    ...defaults,
    ...platformOverrides,
    ...runtimeOverrides,
  };

  const isEnabled = (flagName: string, fallback = false): boolean => {
    if (Object.prototype.hasOwnProperty.call(flags, flagName)) {
      return Boolean(flags[flagName]);
    }
    return fallback;
  };

  const getValue = <T = unknown>(flagName: string, fallback?: T): T | unknown => {
    return Object.prototype.hasOwnProperty.call(flags, flagName) ? flags[flagName] : fallback;
  };

  const setOverride = (flagName: string, value: unknown): void => {
    flags[flagName] = value;
    if (eventBus) {
      eventBus.emit(CORE_EVENT_CHANNELS.FLAGS_UPDATED, { flagName, value, all: { ...flags } });
    }
  };

  const getAll = (): Record<string, unknown> => {
    return { ...flags };
  };

  return Object.freeze({ isEnabled, getValue, setOverride, getAll });
};
