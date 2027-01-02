# @openwebclient/data-types

## 0.3.1

### Patch Changes

- afc6b84: Extract residual closed-world enum-objects (`PlayItemSource`, `DownloadItemSource`, `CatalogCategoryId`), typed watcher/SyncPlay event registries, and `SbcAuthGate` UI copy into `accountCopy.ts`.

## 0.3.0

### Minor Changes

- 188b91f: Export `createPlayerTrackBridge` / `PLAYER_TRACK_KIND` from `@openwebclient/app-kit/player` and `IMAGE_SUBTITLE_CODECS` / `isImageSubtitleCodec` from `@openwebclient/data-types`.
- 2661d9a: Lift `IMAGE_SUBTITLE_CODECS` / `isImageSubtitleCodec` into `@openwebclient/data-types` (re-exported from `@openwebclient/backend-jellyfin`) and lift `createPlayerTrackBridge` / `PLAYER_TRACK_KIND` into `@openwebclient/app-kit/player`.
- 8da6dfd: Lift closed-world L0 string-literal unions into frozen `as const` enum-objects with `isX` runtime guards in `@openwebclient/data-types` and `@openwebclient/primitives`.
