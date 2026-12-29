/** Severity level passed to registered memory pressure listeners. */
export type MemoryPressureLevel = 'moderate' | 'critical';

/** Callback invoked when a memory pressure notification is broadcast. */
export type MemoryPressureHandler = (level: MemoryPressureLevel) => void;

/** Optional configuration for {@link createMemoryPressureManager}. */
export interface MemoryPressureManagerOptions {
  readonly onError?: (id: string, error: unknown) => void;
}

/** Coordinator broadcasting memory pressure events to registered caches and pools. */
export interface MemoryPressureManager {
  register(id: string, handler: MemoryPressureHandler): () => void;
  notify(level: MemoryPressureLevel): void;
  getSubscriberCount(): number;
  destroy(): void;
}

/** Creates a deterministic memory pressure coordinator with isolated error handling. */
export const createMemoryPressureManager = (
  options: MemoryPressureManagerOptions = {},
): MemoryPressureManager => {
  const subscribers = new Map<string, MemoryPressureHandler>();

  const register = (id: string, handler: MemoryPressureHandler): () => void => {
    subscribers.set(id, handler);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      if (subscribers.get(id) === handler) {
        subscribers.delete(id);
      }
    };
  };

  const notify = (level: MemoryPressureLevel): void => {
    for (const [id, handler] of [...subscribers.entries()]) {
      if (subscribers.get(id) !== handler) continue;
      try {
        handler(level);
      } catch (error: unknown) {
        options.onError?.(id, error);
      }
    }
  };

  const getSubscriberCount = (): number => {
    return subscribers.size;
  };

  const destroy = (): void => {
    subscribers.clear();
  };

  return Object.freeze({ register, notify, getSubscriberCount, destroy });
};
