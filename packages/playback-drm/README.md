<div align="center">

# `@openwebclient/playback-drm`

**Zero-Shaka EME/FairPlay DRM controller, license exchange, HDCP resolution caps, clock-skew detection, and offline license manager.**

![npm](https://img.shields.io/npm/v/@openwebclient/playback-drm?color=0969da&label=npm)
![shaka](https://img.shields.io/badge/shaka--player-0%20deps-2da44e)
![bundle](https://img.shields.io/badge/dist%20gzip-5.2%20KB-1f883d)
![sideEffects](https://img.shields.io/badge/sideEffects-false-0969da)
![license](https://img.shields.io/badge/license-MIT-6e7781)

**Jump to:** [Quick Start →](#quick-start) · [Player Integrations →](#player-integrations) · [Capability Matrix →](#browser--key-system-capability-matrix) · [Security Boundaries →](#security-boundary-checklist) · [Benchmark & Footprint →](#benchmark--footprint) · [API →](#api-surface)

</div>

---

## Why This Package Exists

- **Problem:** Browser EME/DRM setup (Widevine, PlayReady, FairPlay), `skd://` ContentId extraction, HDCP 2.2 → 1.4 resolution caps, Smart TV cold-boot RTC clock-skew detection, bounded TEE handle teardown, and offline `persistent-license` pruning are error-prone boilerplate that player teams routinely duplicate.
- **Zero-Shaka Isolation:** `@openwebclient/playback-drm` isolates the entire EME/FairPlay/HDCP/offline-license layer with **0 `shaka-player` dependencies**, **0 React/Vue**, and `sideEffects: false`.

> [!NOTE]
> All modules ship as tree-shakeable ESM with `exactOptionalPropertyTypes: true`, frozen `Object.freeze({...} as const)` enums + runtime guards, and `0` `any` types.

---

## Quick Start

```bash
npm install @openwebclient/playback-drm
```

```ts
import {
  createDrmController,
  createFairPlayController,
  DRM_KEY_SYSTEMS,
  resolveHdcpResolutionCap,
} from '@openwebclient/playback-drm';

const drm = createDrmController({
  closeTimeoutMs: 1500,
});

const handle = await drm.attachToVideo(videoElement, {
  licenseUrl: 'https://drm.example.com/widevine',
  licenseHeaders: { Authorization: 'Bearer <token>' },
});

const cap = resolveHdcpResolutionCap('hdcp-1.4'); // { hdcp: 'hdcp-1.4', maxHeight: 1080, maxBitrateKbps: 8000, downgraded: true }
```

---

## Player Integrations

<details>
<summary><strong>1. Native &lt;video&gt; + EME (Widevine / PlayReady)</strong></summary>

```ts
const drm = createDrmController({ eventBus });
const probe = await drm.probeSupportedKeySystem({
  preferredSystems: [DRM_KEY_SYSTEMS.WIDEVINE, DRM_KEY_SYSTEMS.PLAYREADY],
});

if (probe.supported) {
  const handle = await drm.attachToVideo(videoEl, {
    licenseUrl: 'https://drm.example.com/license',
  });
  // On teardown, bounds hung CDM session.close() and setMediaKeys(null) to closeTimeoutMs
  await handle.dispose();
}
```

</details>

<details>
<summary><strong>2. Safari FairPlay Streaming (FPS) + Certificate Rotation</strong></summary>

```ts
import { createFairPlayController, extractFairPlayContentId } from '@openwebclient/playback-drm';

const fp = createFairPlayController({
  certificateUrl: 'https://drm.example.com/fps/cert',
  licenseUrl: 'https://drm.example.com/fps/ckc',
  certTtlMs: 6 * 60 * 60 * 1000,
});

const contentId = extractFairPlayContentId('skd://asset-99'); // 'asset-99'
const cert = await fp.fetchAppCertificate(); // Coalesces concurrent fetches
const ckc = await fp.exchangeSpcForCkc(spcBytes, contentId); // Auto-refreshes cert on 401/403/412
```

</details>

<details>
<summary><strong>3. Offline Persistent Licenses + ABR HDCP Cap</strong></summary>

```ts
import { createOfflineLicenseManager, resolveHdcpResolutionCap } from '@openwebclient/playback-drm';

const offline = createOfflineLicenseManager({ storage });
offline.saveLicense({
  itemId: 'ep-1',
  sessionId: 'eme-session-1',
  keySystem: DRM_KEY_SYSTEMS.WIDEVINE,
  expiresAtMs: Date.now() + 48 * 60 * 60 * 1000,
});

const removed = offline.pruneExpired();
const hdcpCap = resolveHdcpResolutionCap('hdcp-1.4'); // Clamp ABR maxHeight to 1080p
```

</details>

---

## Browser & Key-System Capability Matrix

| Platform / Browser | Key System (`DRM_KEY_SYSTEMS`) | InitData / Flow | Notes |
| --- | --- | --- | --- |
| **Chrome / Chromium / Android** | `com.widevine.alpha` (`WIDEVINE`) | `cenc` (`MediaKeySession`) | `SW_SECURE_DECODE` default; `SW_SECURE_CRYPTO` in `lowMemoryMode` |
| **Edge (Windows)** | `com.microsoft.playready` (`PLAYREADY`) / `WIDEVINE` | `cenc` (`MediaKeySession`) | Hardware DRM for 4K UHD when HDCP 2.2 is negotiated |
| **Safari (macOS / iOS)** | `com.apple.fps.1_0` (`FAIRPLAY`) | `skd://` + SPC/CKC | `createFairPlayController` coalesces cert fetches & retries 401/403/412 |
| **Firefox** | `com.widevine.alpha` (`WIDEVINE`) | `cenc` (`MediaKeySession`) | Software CDM; HDCP cap falls back to `1080p` / `720p` |
| **Tizen / webOS Smart TVs** | `WIDEVINE` / `PLAYREADY` | `cenc` + bounded teardown | `raceBoundedTeardown` prevents hung TEE handles; `detectClockSkewMs` flags cold-boot RTC drift |

---

## Security-Boundary Checklist

- **Bounded TEE Teardown:** `dispose()` races every `session.close()` and `videoElement.setMediaKeys(null)` against `closeTimeoutMs` (default `1500ms`) so wedged TV/OEM CDM handles never deadlock navigation.
- **HDCP Downgrade Enforcement:** `resolveHdcpResolutionCap` deterministically clamps `hdcp-2.2` → `2160p / 25 Mbps`, `hdcp-1.4` → `1080p / 8 Mbps`, and `none` → `720p / 3.5 Mbps`; `output-restricted` key statuses emit `DRM_OUTPUT_RESTRICTED`.
- **Cold-Boot Clock Skew:** `detectClockSkewMs` inspects HTTP `Date` headers even on `401`/`403` license responses and emits `drm:clock-skew-detected` when drift exceeds `60s`.
- **No Secret Leakage:** License headers and SPC/CKC payloads are never logged or persisted; `createOfflineLicenseManager` stores only `{ itemId, sessionId, keySystem, expiresAtMs }`.

---

## Benchmark & Footprint

Measured on Node.js (`packages/playback-drm/benchmarks/drm.bench.ts`):

- **Dist Footprint (8 unminified ESM files):** `10,546` bytes raw / `5,309` bytes gzip (`~5.2 KB`)
- **Shaka Player Dependencies:** `0`

| Operation | Iterations | Throughput | Latency / op |
| --- | ---: | ---: | ---: |
| `extractFairPlayContentId` (`skd://`) | 100,000 | 21,718,866 ops/sec | 46 ns |
| `resolveHdcpResolutionCap` (`HDCP 1.4`) | 100,000 | 70,884,281 ops/sec | 14 ns |
| `detectClockSkewMs` (HTTP `Date`) | 100,000 | 5,362,937 ops/sec | 186 ns |
| `offlineLicenseManager.getLicense` | 100,000 | 99,502,488 ops/sec | 10 ns |

Reproduce locally:

```bash
npm run build -w @openwebclient/playback-drm
node packages/playback-drm/benchmarks/drm.bench.ts
```

---

## API Surface

- `createDrmController(options)` — EME key-system negotiation, `encrypted` event binding, license exchange, key-status error mapping, and bounded teardown.
- `createFairPlayController(options)` — FairPlay Streaming app-certificate caching/coalescing, TTL expiry, and 401/403/412 cert-rotation retry on SPC/CKC exchange.
- `createOfflineLicenseManager(options)` — `persistent-license` store with deterministic expiry pruning (`getLicense`, `listActiveLicenses`, `pruneExpired`, `revokeLicense`).
- `resolveHdcpResolutionCap(hdcp)` — HDCP 2.2 / 1.4 / none resolution & bitrate caps.
- `extractFairPlayContentId(skdUri)` — normalizes `skd://` ContentIds.
- `detectClockSkewMs(serverDateHeader, localNowMs, thresholdMs)` — HTTP `Date` drift detector.
- Frozen enums & guards: `DRM_KEY_SYSTEMS`, `HDCP_VERSIONS`, `DRM_KEY_STATUSES`, `DRM_ERROR_CODES`, `isDrmKeySystem`, `isHdcpVersion`, `isDrmKeyStatus`.

---

## Where to Go Next

- **Benchmark Script:** [benchmarks/drm.bench.ts](./benchmarks/drm.bench.ts) — runnable micro-benchmark and gzipped dist audit.
- **Repository:** [OpenClient on GitHub](https://github.com/openwebclient/openwebclient) · [Report an Issue](https://github.com/openwebclient/openwebclient/issues)
