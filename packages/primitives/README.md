# @openwebclient/primitives

Wave-0 zero-dependency isomorphic runtime helpers shared across core, platform, backend, media, and UI packages without cross-layer coupling.

- **Dependencies:** none (`Wave 0`)
- **Subpaths:** `./guards`, `./html`, `./semver`, `./hash`, `./json`, `./http`, `./redact`, `./mock`, `./timecode`

## Exported Primitives

- `./guards`: `isRecord`, `pickStrings`, `safeJsonParse`, `toRecordArray`, `toStringRecord`
- `./html`: `escapeHtml`, `escapeHtmlAttr`
- `./http`: `fetchTextWithTimeout`, `computeBackoffDelayMs`, `defaultSleep`, `parseRetryAfterMs`, `RETRYABLE_HTTP_STATUSES`
- `./redact`: `isSensitiveKey`, `isSecretKeyName`, `isSecretStringValue`, `findEmbeddedSecretPath`, `redactSensitiveValue`, `redactSensitiveConfigFields`
- `./semver` / `./hash` / `./json` / `./mock` / `./timecode`: `compareSemver`, `fnv1aHash`, `constantTimeHexEqual`, `canonicalJsonStringify`, `mockFactory`, `formatTimecode`
