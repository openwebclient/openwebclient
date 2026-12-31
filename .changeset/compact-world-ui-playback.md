---
"@openwebclient/ui-player": patch
"@openwebclient/ui-player-chrome": patch
---

Replace inline/naked string unions, bare-literal guard chains, and repeated `sbc-*`, `data-*`, `.key`, and threshold literals with frozen `Object.freeze({...} as const)` closed-world enums, runtime `is*` guards, and protocol constant maps across `ui-player` and `ui-player-chrome`.
