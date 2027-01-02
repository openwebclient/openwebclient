# @openwebclient/ui-player

## 0.2.4

### Patch Changes

- eda8968: Unblock `loadStream()` from sidecar subtitle fetching and close `#settings-menu` on pause, `TOGGLE_PLAY`, pause overlay click, and `Escape`.
- d4c02ec: Hoist shared `KEYBOARD_KEY` into `@openwebclient/data-types/keyboard` and extract frozen DOM selector, shortcut key, and event constant maps across `ui-player` and `workbench`.
- Updated dependencies [2e26fee]
- Updated dependencies [860ae97]
- Updated dependencies [d4c02ec]
  - @openwebclient/ui-kit@0.2.4
  - @openwebclient/ui-tokens@0.3.2
  - @openwebclient/data-types@0.3.5

## 0.2.3

### Patch Changes

- a964c17: Extract inline UI/UX copy from player, source launcher, and book reader templates into typed i18n-ready catalogs and centralize the `'Default'` audio track fallback.
- Updated dependencies [9ade53e]
- Updated dependencies [a964c17]
  - @openwebclient/ui-kit@0.2.3
  - @openwebclient/ui-player-chrome@0.1.4

## 0.2.2

### Patch Changes

- 32629ab: Lift repeated L0 discriminants (`CAPTION_TRACK_MODE`, `PLAYER_SKIP_MODE`, `PLAYER_QUALITY_CEILING`, `CATALOG_STREAM_FORMAT`, `TRACK_TOGGLE_MODE`, and `THEME_POLARITY`) into frozen enums with runtime `is*` guards across `ui-player` and `app-kit`.
- Updated dependencies [992b9bb]
  - @openwebclient/ui-kit@0.2.2

## 0.2.1

### Patch Changes

- 7183f15: Replace inline/naked string unions, bare-literal guard chains, and repeated `sbc-*`, `data-*`, `.key`, and threshold literals with frozen `Object.freeze({...} as const)` closed-world enums, runtime `is*` guards, and protocol constant maps across `ui-player` and `ui-player-chrome`.
- Updated dependencies [188b91f]
- Updated dependencies [9412afe]
- Updated dependencies [7183f15]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
- Updated dependencies [5cd53c6]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/ui-tokens@0.3.1
  - @openwebclient/ui-kit@0.2.1
  - @openwebclient/ui-player-chrome@0.1.3
  - @openwebclient/primitives@0.3.0
  - @openwebclient/playback-core@0.1.4
  - @openwebclient/media-core@0.2.1
  - @openwebclient/media-parsers@0.1.4
  - @openwebclient/subtitle-ass@0.1.2
