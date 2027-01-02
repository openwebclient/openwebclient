# @openwebclient/ui-player-chrome

## 0.1.6

### Patch Changes

- a0e6630: Extract residual inline UI copy in `ui-player-chrome/src/live/` and `ui-catalog` into frozen `*_LABEL_KEY` enum objects, computed default English label catalogs, and resolver helpers.
- Updated dependencies [6fbe455]
- Updated dependencies [1aaaf17]
- Updated dependencies [4e13dc4]
  - @openwebclient/media-parsers@0.1.5
  - @openwebclient/data-types@0.3.3

## 0.1.5

### Patch Changes

- 7315b74: Extract inline UI copy in `ui-account` and `ui-player-chrome` into typed i18n-ready copy catalogs with colocated unit tests.
- Updated dependencies [b15468b]
  - @openwebclient/data-types@0.3.2
  - @openwebclient/primitives@0.3.1

## 0.1.4

### Patch Changes

- a964c17: Extract inline UI/UX copy from player, source launcher, and book reader templates into typed i18n-ready catalogs and centralize the `'Default'` audio track fallback.
- Updated dependencies [9ade53e]
  - @openwebclient/ui-kit@0.2.3

## 0.1.3

### Patch Changes

- 7183f15: Replace inline/naked string unions, bare-literal guard chains, and repeated `sbc-*`, `data-*`, `.key`, and threshold literals with frozen `Object.freeze({...} as const)` closed-world enums, runtime `is*` guards, and protocol constant maps across `ui-player` and `ui-player-chrome`.
- Updated dependencies [188b91f]
- Updated dependencies [9412afe]
- Updated dependencies [2661d9a]
- Updated dependencies [8da6dfd]
  - @openwebclient/data-types@0.3.0
  - @openwebclient/ui-kit@0.2.1
  - @openwebclient/primitives@0.3.0
  - @openwebclient/media-parsers@0.1.4
  - @openwebclient/media-syncplay@0.1.3
