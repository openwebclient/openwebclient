# @openwebclient/data-types

Wave-0 zero-dependency TypeScript contracts shared across all OpenClient packages (media metadata, backend contracts, finite-state environment config, reactive config, L0/L1 protocols, runtime interfaces, and player DI ports).

- **Dependencies:** none (`Wave 0`)
- **Consumers:** `@openwebclient/primitives`, `@openwebclient/core`, `@openwebclient/platform`, `@openwebclient/backend-contract`, `@openwebclient/media-core`, `@openwebclient/media-shaka`, `@openwebclient/ui-catalog`, `@openwebclient/ui-player`, `@openwebclient/ui-ecosystem`, `@openwebclient/app-kit`

## Subpath Exports

| Subpath | Contents |
| --- | --- |
| `@openwebclient/data-types` | Full barrel re-export of all Wave-0 data contracts |
| `@openwebclient/data-types/media` | `MediaItem`, `MediaEpisode`, `MediaSeason`, `SkipSegment` |
| `@openwebclient/data-types/backend` | `BackendCapabilities`, `PlaybackInfoResult`, auth/profile records |
| `@openwebclient/data-types/env` | `OpenClientEnvConfig`, `BackendEnvironmentLevel`, deployment targets |
| `@openwebclient/data-types/reactive-config` | `ReactiveRuntimeConfigSlice`, `RuntimeConfigUpdatedDetail`, `ClientStateLike` |
| `@openwebclient/data-types/runtime` | `EventBus`, `ReactiveStore`, `FeatureFlags`, `PersistedStorage`, `StructuredLogger` |
| `@openwebclient/data-types/l0` | L0 canonical resource envelopes and conformance descriptors |
| `@openwebclient/data-types/l1` | L1 capability constants and extension contracts |
| `@openwebclient/data-types/player` | `PlayerDriverPort`, `PlaybackState`, `QosMetrics`, `StreamAdapterLike` |
| `@openwebclient/data-types/player-ui` | `ShakaModuleLike`, `MediaElementSourceLike`, `EpisodeDrawerItem`, `EpisodeDrawerSeason` |
