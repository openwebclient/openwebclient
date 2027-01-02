# @openwebclient/backend-jellyfin

## 0.2.3

### Patch Changes

- afc6b84: Extract residual closed-world enum-objects (`PlayItemSource`, `DownloadItemSource`, `CatalogCategoryId`), typed watcher/SyncPlay event registries, and `SbcAuthGate` UI copy into `accountCopy.ts`.
- Updated dependencies [afc6b84]
  - @openwebclient/data-types@0.3.1

## 0.2.2

### Patch Changes

- 639a6c3: Phase-3 L0 lifts for backend packages: deduplicate the 20-key `providerCapabilities` shape via `resolveProviderCapabilities`, lift streaming strategy format discriminants into frozen `STREAMING_FORMAT` + `isStreamingFormat` guard, and narrow open `Record<string, unknown>` hotspots in `adminAndMetadata.ts`.
- Updated dependencies [639a6c3]
  - @openwebclient/backend-contract@0.2.2

## 0.2.1

### Patch Changes

- 2661d9a: Lift `IMAGE_SUBTITLE_CODECS` / `isImageSubtitleCodec` into `@openwebclient/data-types` (re-exported from `@openwebclient/backend-jellyfin`) and lift `createPlayerTrackBridge` / `PLAYER_TRACK_KIND` into `@openwebclient/app-kit/player`.
- Updated dependencies [188b91f]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/backend-contract@0.2.1
  - @openwebclient/transport@0.1.3
