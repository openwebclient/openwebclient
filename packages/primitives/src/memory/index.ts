export {
  createViewportReclaimer,
  getDefaultViewportReclaimer,
  resetDefaultViewportReclaimer,
} from '@openwebclient/viewport-reclaimer';
export { createBoundedCache, type BoundedCache, type BoundedCacheOptions, type BoundedCacheStats } from './boundedCache.ts';
export {
  createBoundedPrefetchCache,
  type BoundedPrefetchCache,
  type PrefetchedResource,
} from './lruByteCache.ts';
export {
  createMemoryPressureManager,
  type MemoryPressureHandler,
  type MemoryPressureLevel,
  type MemoryPressureManager,
  type MemoryPressureManagerOptions,
} from './memoryPressureManager.ts';
export type {
  ViewportObserverLike,
  ViewportReclaimHandlers,
  ViewportReclaimer,
  ViewportReclaimerOptions,
  ViewportReclaimerStats,
} from './types.ts';
