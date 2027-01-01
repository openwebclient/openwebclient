---
"@openwebclient/backend-contract": patch
"@openwebclient/backend-jellyfin": patch
"@openwebclient/backend-mock": patch
---

Phase-3 L0 lifts for backend packages: deduplicate the 20-key `providerCapabilities` shape via `resolveProviderCapabilities`, lift streaming strategy format discriminants into frozen `STREAMING_FORMAT` + `isStreamingFormat` guard, and narrow open `Record<string, unknown>` hotspots in `adminAndMetadata.ts`.
