<div align="center">

# Reference — Backend DI, Production Media Stack & 14 `@openwebclient/*` Packages

**Full `MediaBackendContract` adapters, Shaka MSE/EME/DRM/Ad/QoE stack, and all 14 granular `@openwebclient/*` workspace packages.**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](../../README.md)
[![Reference Home](https://img.shields.io/badge/Diataxis-Reference-6366f1.svg)](./README.md)
[![Packages: 14](https://img.shields.io/badge/Packages-14%20%40openwebclient%2F*-6366f1.svg)](#3-all-14-openwebclient-workspace-packages)

**Jump to:** &nbsp; [**← Root README**](../../README.md) &nbsp;·&nbsp; [**1. Backend DI →**](#1-backend-dependency-injection-packagesbackend-) &nbsp;·&nbsp; [**2. Media, Ad & QoE Stack →**](#2-production-media-ad--telemetry-stack-packagesmedia-) &nbsp;·&nbsp; [**3. 14 Workspace Packages →**](#3-all-14-openwebclient-workspace-packages)

</div>

---

## 1. Backend Dependency Injection (`packages/backend-*`)

Every component, plugin, and consuming application interacts with an injected **`MediaBackendContract`** validated by `assertMediaBackendContract()`:

| Adapter | Package & Export | Capabilities & Parity |
| :--- | :--- | :--- |
| **Streaming OTT / SVOD API** | `@openwebclient/backend-ott` (`createStreamingOttBackendAdapter`) | OAuth2 password + Device PIN + QR pairing + single-flight 401 token refresh, multi-profile CRUD, catalog/seasons/episodes/similar/search, watchlist/history/ratings/playlists, adaptive DASH/HLS + DRM + skip segments + ad breaks + concurrent-stream leases, live channels, offline download entitlements |
| **Jellyfin Server REST + WebSocket API** | `@openwebclient/backend-jellyfin` (`createJellyfinBackendAdapter`, `createJellyfinSocketClient`), `@openwebclient/backend-contract` (`createServerRegistry`) | Authentic `MediaBrowser` `Authorization` headers, `/System/Info/Public` discovery & multi-server registry, `/Users/AuthenticateByName`, Quick Connect, persistent `/socket` WebSocket (`ForceKeepAlive`/`KeepAlive`, backoff reconnect, `Playstate`/`GeneralCommand`/`SyncPlay`/`LibraryChanged`/`Sessions`), multi-library Views, DirectPlay vs. Transcode `/PlaybackInfo`, Trickplay, Live TV EPG + DVR, SyncPlay, Remote Cast `/Sessions`, Admin tasks/API keys/logs, Metadata/Collections REST & First-Run Setup Wizard REST |
| **Zero-Network Reference Adapter** | `@openwebclient/backend-contract` (`createInMemoryBackendAdapter({ flavor: 'ott' \| 'jellyfin' })`) | Deterministic contract implementation for offline Workbench previews, unit suites, and browser smoke tests |

All network adapters share `createJsonHttpClient` (`packages/backend-contract/src/httpClient.ts` + `httpRetry.ts`), providing:
- **Single-flight 401 refresh & replay** so concurrent expired-token requests trigger only one refresh call.
- **Exponential backoff with full jitter & `Retry-After` honoring** on `408`, `429`, `500`, `502`, `503`, `504`, and transient network failures.

---

## 2. Production Media, Ad & Telemetry Stack (`packages/media-*`)

- **MSE / EME / Native TV Playback & DRM:** `createShakaEngineAdapter` (Google Shaka Player unified DASH `.mpd` + HLS `.m3u8` + Widevine/PlayReady/FairPlay DRM tuned from `DeviceContext`), `createVideoElementDriver` (Smart TV MSE micro-gap recovery + live QoS metrics), `createTizenAvPlayDriver` (legacy Samsung Tizen 3/4 `webapis.avplay` native fallback), `createDrmController` (W3C EME negotiation + HDCP `output-restricted` / `expired`), `createFairPlayController` (Safari FPS SPC/CKC exchange + HDCP 2.2→1.4 resolution downgrade `resolveHdcpResolutionCap`), and `createOfflineLicenseManager` (EME `persistent-license` persistence & expiration).
- **Ad Standards, Consent & Observability:** Clean-room VAST 3.0/4.x (`parseVastXml`) & IAB VMAP 1.0 multi-break (`parseVmapXml`) parsers, bidirectional SSAI stitched-timeline + seek-lock (`createSsaiTimeline`), DI Google IMA (`createImaSdkAdapter`), IAB OMID viewability (`createOmidViewabilityAdapter`), TrueX opt-in (`createTruexAdAdapter`), Google PAL nonce (`createPalNonceAdapter`), VAST quartile/skip manager (`createAdBreakManager`), GDPR TCF v2.2 / OneTrust CMP consent manager (`createConsentManager`), and consent-gated Sentry/Datadog/Mux/Segment adapters (`createObservabilitySinks`).
- **Stream Reliability & Telemetry:** Automated concurrent-stream lease keep-alive plugin (`createStreamKeepAlivePlugin` with `409` eviction & stop/unload release), Mux/OTel-style batched QoE beacon transport (`createQoeBeaconTransport` with retry + unload-safe `navigator.sendBeacon`), and online/offline connectivity monitor (`createNetworkMonitor`).
- **Trickplay, DeviceProfile & Subtitles:** Binary `.bif` parser (`parseBif`, `buildBifBuffer`) with leak-free JPEG `Blob`/`ObjectURL` scrubbing (`createBifThumbPreview`), Jellyfin 10.9+ tiled JPEG Trickplay sprite resolver (`resolveTrickplaySpritePosition`), dynamic `MediaCapabilities`/`canPlayType` Jellyfin `DeviceProfile` prober (`probeBrowserDeviceProfile`), zero-upfront-cost lazy WASM `libass` (`JASSUB`) loader (`createLazyJassubBridge`, `SAMPLE_ASS_SUBTITLE_TRACK`, `SbcVideoPlayer.assBridge` sync + disconnect teardown) with `±ms` delay offset (`applySubtitleDelayOffset`), public Shaka DASH/HLS demo streams (`PUBLIC_SHAKA_DEMO_STREAMS`), dual subtitle merger (`mergeDualSubtitleCues`), Jellyfin 10.10+ MediaSegments normalizer (`normalizeMediaSegments`), external player intents (`buildExternalPlayerUrl` for VLC/MPV/Infuse), and XSS-sanitized WebVTT/SRT/ASS parser (`parseSubtitles`).
- **Ecosystem Controllers & Binary Book Decoders:** `createPlaybackEngine`, `createAudioQueue`, `createSyncPlayController`, `createDownloadManager`, `createCastController`, plus clean-room zero-dependency binary archive decoders (`parseZipArchive`, `decodeCbzArchive`, `decodeEpubArchive`, `decodePdfDocument`, `decodeBookArchive`) with ZIP-slip protection, `DecompressionStream('deflate-raw')` support, optional DI `epubjsAdapter`/`pdfjsAdapter` hooks, and leak-free `SbcBookReader.loadArchive()` ObjectURL cleanup on disconnect.

---

## 3. All 14 `@openwebclient/*` Workspace Packages

Every workspace package under `packages/` ships its own standalone `README.md` with complete Configuration & Data Contract tables ([RFC-001 Section 10.10 — Data Contract Hygiene](https://github.com/bbcawodu/engineering-rfcs)):

| Workspace Package | Layer & Responsibility | Docs & Data Contract |
| :--- | :--- | :--- |
| **`@openwebclient/core`** | EventBus, ReactiveStore, ClientRouter, I18n, FeatureFlags, Multi-Armed Bandits, SDUI Layout Engine, Consent, OpsSignals, ViewportReclaimer, SSR & Safe Storage | [README](../../packages/core/README.md) |
| **`@openwebclient/platform`** | 14-target `DeviceContext`, Spatial DOM & LRUD/Gamepad Input, Tizen Media Keys, App Lifecycle Guard, Screen Wake Lock, OEM Billing & TTS | [README](../../packages/platform/README.md) |
| **`@openwebclient/backend-contract`** | DI `MediaBackendContract`, resilient JSON HTTP client, retry/backoff, `ServerRegistry`, catalog fixtures & contract test harness | [README](../../packages/backend-contract/README.md) |
| **`@openwebclient/backend-jellyfin`** | Live Jellyfin `10.9+/10.10+` REST + `/socket` WebSocket adapter, `MediaBrowser` auth, SyncPlay & dynamic `DeviceProfile` | [README](../../packages/backend-jellyfin/README.md) |
| **`@openwebclient/backend-ott`** | Commercial OTT REST adapter with single-flight `401` refresh, terminal `4xx` vs. transient `5xx`/`429` isolation & revoke-before-delete logout | [README](../../packages/backend-ott/README.md) |
| **`@openwebclient/media-core`** | `PlaybackEngine`, Focus-Intent & Next-Episode Predictive Pre-Warmer, QoE Beacons (ring-buffered), Stream Keep-Alive, BIF, ASS/JASSUB & VLC Stream Resolver | [README](../../packages/media-core/README.md) |
| **`@openwebclient/media-shaka`** | Shaka Player DASH/HLS adapter, 0ms Prefetch Cache Hook, EME DRM (bounded teardown + clock-skew detection), FairPlay cert rotation, HDCP caps & Tizen AVPlay | [README](../../packages/media-shaka/README.md) |
| **`@openwebclient/media-ads`** | Clean-room VAST 3.0/4.x, IAB VMAP 1.0, SSAI stitched timeline + seek-lock, Google IMA, IAB OMID, TrueX & Google PAL nonce | [README](../../packages/media-ads/README.md) |
| **`@openwebclient/media-books`** | Zero-dependency ZIP/CBZ/EPUB/PDF archive decoders with ZIP-slip protection and leak-free `ObjectURL` cleanup | [README](../../packages/media-books/README.md) |
| **`@openwebclient/ui-kit`** | `BaseElement` (universal teardown + live kill-switches), RFC-005 Display Matrix, `<sbc-layout-inspector>`, `canPlayAmbientPreview` gate, 5 cinema theme presets, tokens & atomic/primitive/inspector `<sbc-*>` elements | [README](../../packages/ui-kit/README.md) |
| **`@openwebclient/ui-player`** | Player elements (`sbc-video-player`, `sbc-cast-picker`, `sbc-subtitle-previewer`, `sbc-content-rating-bug`, `sbc-live-badge`, `sbc-skip-button`, `sbc-qos-hud`, `sbc-source-launcher`) with one-shot intro skip | [README](../../packages/ui-player/README.md) |
| **`@openwebclient/ui-catalog`** | Discovery, gated ambient hero previews (`sbc-hero`), SDUI (`sbc-sdui-page`), photo viewer, community, downloads, account/auth, multi-server, profile, paywall, compliance & virtualized 10,000-item `sbc-recycler-rail` | [README](../../packages/ui-catalog/README.md) |
| **`@openwebclient/ui-live` / `ui-books` / `ui-music` / `ui-admin`** | Focused opt-in vertical packages (Live TV EPG/DVR & SyncPlay, CBZ/EPUB/PDF Book Reader, Music Hub & Mini Player, 8-Tab Admin & Setup Wizard) | [ui-live](../../packages/ui-live/README.md) · [ui-books](../../packages/ui-books/README.md) · [ui-music](../../packages/ui-music/README.md) · [ui-admin](../../packages/ui-admin/README.md) |
| **`@openwebclient/data-types` / `primitives` / `math` / `ui-tokens`** | Wave-0 zero-dependency contracts, runtime primitives, deterministic math & design/motion/surface tokens | [data-types](../../packages/data-types/README.md) · [math](../../packages/math/README.md) · [ui-tokens](../../packages/ui-tokens/README.md) |

---

## Where to Go Next

- **Status:** You have the full Backend DI adapter matrix, Media/Ad/QoE stack reference, and 14-package workspace index.
- **Next Logical Steps:** [**← Root README**](../../README.md) &nbsp;·&nbsp; [**📊 Stakeholder ROI & Benchmarks →**](./stakeholder-roi-and-benchmarks.md) &nbsp;·&nbsp; [**🏛️ Layered Architecture →**](../explanation/architecture.md)
