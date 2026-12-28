<div align="center">

# `@openwebclient/core` — Bounded Memory & Pressure Management

**O(1) LRU byte/entry-bounded caches, deterministic pressure reclamation, and off-screen viewport dehydration for Smart TVs.**

[**← Core README**](../README.md)

</div>

---

**Problem Solved:** Long playback/catalog sessions on constrained Smart TVs exhaust memory when caches grow unbounded or heavy views stay hydrated off-screen. `@openwebclient/core/memory` provides tiny (`< 1 KB` gzip) deterministic primitives to bound cache entries and bytes and coordinate reclamation under memory pressure.

## Data Contracts

### `createBoundedCache<V>(options)`

| Option / Method | Type / Signature | Default / Semantics |
| :--- | :--- | :--- |
| `maxEntries` | `number` | Required upper entry ceiling (`<= 0` disables retention). |
| `maxBytes` | `number \| undefined` | Optional byte budget; entries larger than `maxBytes` are skipped safely without evicting live entries. |
| `estimateBytes` | `(value: V, key: string) => number` | Custom byte estimator per cached entry. |
| `onEvict` | `(key: string, value: V) => void` | Cleanup callback invoked on LRU eviction, `evictTo()`, `delete()`, or `clear()`. |
| `evictTo(targetRatio)` | `(ratio: number) => number` | Evicts oldest entries down to `targetRatio` of `size`/`bytes` during pressure events. |
| `stats()` | `() => BoundedCacheStats` | Frozen snapshot `{ size, bytes, maxEntries, maxBytes, hits, misses, evictions }`. |

## `createMemoryPressureManager(options?)`

- `register(id, (level: 'moderate' | 'critical') => void)` → returns idempotent `unregister()` guarded against stale same-ID re-registration.
- `notify(level)` invokes registered reclaimers deterministically with isolated error handling (`options.onError`).
- `destroy()` clears all subscribers cleanly.

## Lazy Route & Component Registry (`src/components/lazyRegistry.ts`)

For Smart TVs and large SPAs sharing `COMPONENT_REGISTRY` (73 `<sbc-*>` elements), `src/components/lazyRegistry.ts` partitions tags into 8 dynamic `import()` groups (`shell`, `discovery`, `player`, `account`, `live`, `books`, `music`, `admin`) targeting granular `@openwebclient/ui-*` subpaths and mapped to canonical views via `COMPONENT_VIEW_GROUPS`, reducing initial boot parse memory (`registerComponentGroup`, `ensureComponentsForView`, `ensureComponentsForTags`, `getLoadedComponentGroups`).

## Shared Guards & HTML Escaping (`@openwebclient/core`)

- `isRecord(value)` (`guards.ts`) and `escapeHtml(value)` / `escapeHtmlAttr(value)` (`web/escapeHtml.ts`) provide single-source implementations reused across `core`, `ui-kit`, and `ui-player`.

