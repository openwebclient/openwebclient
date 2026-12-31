# `@openwebclient/media-ads`

Zero-DOM, zero-framework, `sideEffects: false` TypeScript modules for **VAST 3.0/4.x** and **VMAP 1.0** XML parsing, **SSAI** content/stream timeline math, **quartile/skip** beacon tracking, and optional **PAL**, **OMID**, **Google IMA**, and **TrueX** adapters.

Runs identically in **Node >= 22.18**, **Web Workers**, **Edge Workers**, **Smart TVs**, and **browsers** with **0 runtime DOM or XML parser dependencies**.

---

## Why Use This Package?

Every indie video player, FAST-channel fork, or IPTV app adding client-side or server-side ads hits the same recurring bugs:
1. **Aging XML ad libraries (`vast-client`, `vmap`) pull in browser `DOMParser` or Node XML polyfills**, breaking Web Workers, Edge runtimes, and strict Smart TV builds.
2. **SSAI timeline math is routinely omitted**, causing scrubbers to jump past unwatched mid-rolls, double-count overlapping ad ranges, or desync content duration from stitched stream duration.
3. **Vendor ad scripts (IMA, PAL, OMID, TrueX) are blocked or absent on Smart TVs**, crashing playback if not wrapped behind dependency-injected clean-room fallbacks.

`@openwebclient/media-ads` solves all three in **5.79 KB gzipped total** across 7 tree-shakeable subpath exports.

---

## Install

```bash
npm install @openwebclient/media-ads
```

---

## Subpath Exports & Verified Footprint

Measured directly from compiled ESM output (`dist/*.js`) with `gzip` level 6 via [`benchmarks/parse-bench.mjs`](./benchmarks/parse-bench.mjs):

| Subpath | Module | Raw Size | Gzip Size | Key Exports |
| --- | --- | ---: | ---: | --- |
| `@openwebclient/media-ads` | `dist/index.js` | 505 B | 260 B | Re-exports all parsers, timeline, manager & adapters |
| `@openwebclient/media-ads/vast` | `dist/vastParser.js` | 2,533 B | 1,283 B | `parseVastXml`, `parseVastTimecodeSec`, `mergeVastWrapperChain` |
| `@openwebclient/media-ads/vmap` | `dist/vmapParser.js` | 1,580 B | 824 B | `parseVmapXml` |
| `@openwebclient/media-ads/ssai` | `dist/ssaiTimeline.js` | 1,376 B | 619 B | `createSsaiTimeline` |
| `@openwebclient/media-ads/adBreakManager` | `dist/adBreakManager.js` | 1,859 B | 981 B | `createAdBreakManager` |
| `@openwebclient/media-ads/reconciler` | `dist/adBreakReconciler.js` | 1,401 B | 749 B | `reconcileActiveAdBreak`, `createLiveAdTransitionBuffer` |
| `@openwebclient/media-ads/pal` | `dist/palNonce.js` | 1,445 B | 675 B | `createPalNonceAdapter` |
| `@openwebclient/media-ads/adapters` | `dist/adSdkAdapters.js` | 1,257 B | 655 B | `createImaSdkAdapter`, `createOmidViewabilityAdapter`, `createTruexAdAdapter` |

### Why `@openwebclient/media-ads` vs. Aging DOM-Coupled Libraries

| Capability | `@openwebclient/media-ads` | `vast-client` / `vmap` |
| --- | --- | --- |
| Runtime DOM / `DOMParser` required | **No (0 DOM dependencies)** | Yes (or Node XML polyfill) |
| Web Worker & Edge Worker safe | **Yes** | Requires polyfill |
| VAST 3/4 + Wrapper chains + VMAP 1.0 | **Yes (1.28 KB + 0.82 KB gz)** | Separate packages |
| SSAI content ↔ stream timeline + seek lock | **Built-in (`./ssai`, 619 B gz)** | Not included |
| PAL / OMID / IMA / TrueX clean-room adapters | **Built-in (`./pal`, `./adapters`)** | Not included |

**Measured Throughput (Node v24.2.0, `benchmarks/parse-bench.mjs`):**
- `parseVastXml` (VAST 4.2): **68,127 ops/s** (`14.68 us/op`)
- `parseVmapXml` (3-break VMAP 1.0): **60,155 ops/s** (`16.62 us/op`)
- `createSsaiTimeline` (map + seek clamp): **448,845 ops/s** (`2.23 us/op`)
- `createAdBreakManager` (full pod lifecycle): **320,827 ops/s** (`3.12 us/op`)

---

## Quick Start (Node, Web Workers & Browsers)

### 1. Zero-DOM VAST 3/4 Parsing & Wrapper Chains (`./vast`)

```ts
import { mergeVastWrapperChain, parseVastXml } from '@openwebclient/media-ads/vast';

const wrapper = parseVastXml(`
  <VAST version="4.0">
    <Ad id="w1"><Wrapper>
      <VASTAdTagURI><![CDATA[https://ads.example/inline.xml]]></VASTAdTagURI>
      <Impression>https://imp.example/wrapper</Impression>
    </Wrapper></Ad>
  </VAST>
`);

const inline = parseVastXml(`
  <VAST version="4.2">
    <Ad id="ad-1"><InLine>
      <AdTitle><![CDATA[Launch Spot]]></AdTitle>
      <Impression>https://imp.example/inline</Impression>
      <Creatives><Creative><Linear skipoffset="25%">
        <Duration>00:00:20</Duration>
        <TrackingEvents><Tracking event="start">https://trk.example/start</Tracking></TrackingEvents>
        <MediaFiles><MediaFile type="video/mp4" width="1280" height="720">https://cdn.example/ad.mp4</MediaFile></MediaFiles>
      </Linear></Creative></Creatives>
    </InLine></Ad>
  </VAST>
`);

const resolved = mergeVastWrapperChain([wrapper, inline]);
const pod = resolved.toAdPod('pre-roll'); // skippableAfterSec: 5 (25% of 20s)
```

### 2. VMAP 1.0 Multi-Break Schedules (`./vmap`)

```ts
import { parseVmapXml } from '@openwebclient/media-ads/vmap';

const schedule = parseVmapXml(vmapXml);
// schedule.breaks is sorted deterministically: pre-roll -> mid-roll -> post-roll
```

### 3. SSAI Content ↔ Stream Timeline & Seek-Lock (`./ssai`)

```ts
import { createSsaiTimeline } from '@openwebclient/media-ads/ssai';

const timeline = createSsaiTimeline([
  { id: 'pre', startSec: 0, endSec: 15 },
  { id: 'mid', startSec: 115, endSec: 145 },
]);

timeline.contentToStreamTime(100); // 145
timeline.streamToContentTime(160); // 115
timeline.getContentDuration(345);  // 300

timeline.markRangeWatched('pre');
const seek = timeline.clampSeekOutsideAdBreak(50, 200);
// seek -> { streamSec: 115, blockedByAd: { id: 'mid', startSec: 115, endSec: 145, watched: false } }
```

### 4. Quartile Beacon Deduplication & Skip Enforcement (`./adBreakManager`)

```ts
import { createAdBreakManager } from '@openwebclient/media-ads/adBreakManager';

const manager = createAdBreakManager({
  beaconSink: (entry) => console.log(entry.eventType, entry.adId),
});

manager.startPod({ id: 'pod-1', ads: [{ id: 'ad-1', durationSec: 20, skippableAfterSec: 5 }] });
manager.advance(5); // fires firstQuartile once; state.canSkip === true
manager.skipAd();   // fires skip and advances or completes pod
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **VAST / VMAP** = IAB XML standards for single linear video ads (`VAST`) and pre/mid/post-roll schedules (`VMAP`) · **SSAI** = Server-Side Ad Insertion where ads are stitched into one stream · **OMID** = IAB Open Measurement viewability SDK · **PAL** = Google Programmatic Access Library for anti-fraud ad nonces.

### Ad SDK & Nonce Adapter Options

| Factory / Interface | Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `createImaSdkAdapter(options)` | `adsLoader` | `ImaAdsLoaderLike \| null` | `null` | When provided, `mode === 'google-ima'`; otherwise `'clean-room-fallback'`. Defaults slot size to `1280x720`. |
| `createOmidViewabilityAdapter(options)` | `client` | `OmidSessionClientLike \| null` | `null` | Optional injected OMID session client; records lifecycle events in memory even when `null`. |
| `createOmidViewabilityAdapter(options)` | `partnerName` / `partnerVersion` | `string` / `string` | `'OpenClient'` / `'1.0.0'` | Forwarded to `client.startSession()` on `start()`. |
| `createTruexAdAdapter(options)` | `client` | `TruexClientLike \| null` | `null` | Exposes `available: Boolean(client)`; when `null`, `offerInteractiveOptIn()` resolves `{ optedIn: false, skipLinearPod: false }`. |
| `CreatePalNonceAdapterOptions` | `palSdk` | `PalSdkLike \| null` | `null` | Explicit PAL SDK; otherwise probes `globalThis.google?.ima?.pal`. |
| `CreatePalNonceAdapterOptions` | `eventBus` | `EventBus \| null` | `null` | Emits `ads:pal-nonce` with `{ nonce, sdkBacked }`. |
| `CreatePalNonceAdapterOptions` | `playerType` / `playerVersion` | `string` / `string` | `'OpenClientShaka'` / `'0.1.0'` | Populated onto `PalSdkLike.NonceRequest`. |

### SSAI Timeline & XML Parser Contracts

| Function / Type | Input / Field | Type | Default / Normalization | Semantics |
| :--- | :--- | :--- | :--- | :--- |
| `createSsaiTimeline(initialRanges)` | `initialRanges` | `ReadonlyArray<SsaiAdRange>` | `[]` | Filters negative/non-finite ranges (`startSec < 0` or `endSec <= startSec`), normalizes overlapping/subsumed ranges, and sorts ascending. |
| `parseVastXml(xml)` | `xml` | `string` | `version: '4.0'`, `durationSec: 15`, `type: 'video/mp4'` | Unwraps `<![CDATA[...]]>`, parses `HH:MM:SS` and `0%–100%` `skipoffset`, extracts `<Wrapper>` `<VASTAdTagURI>`, and skips non-linear `<InLine>` ads. |
| `parseVmapXml(xml)` | `xml` | `string` | `version: '1.0'`, `breakType: 'linear'`, `timeOffset: 'start'` | Resolves `start`/`00:00:00`/`0%` → `'pre-roll'`, `end`/`100%` → `'post-roll'`, positive offsets → `'mid-roll'`, and sorts breaks deterministically. |

---

## Where to Go Next

- **Outreach & Adoption Notes:** [Video-Dev / FAST-Channel Outreach Kit →](./OUTREACH.md)
- **Related Packages:** [`@openwebclient/media-parsers` →](../media-parsers/README.md) · [`@openwebclient/media-core` →](../media-core/README.md) · [`@openwebclient/core` →](../core/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md)
