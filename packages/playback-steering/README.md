<div align="center">

# `@openwebclient/playback-steering`

**Zero-dependency, strict-TypeScript Multi-CDN Content Steering & CTA-5006 CMSD engine for web video players.**

![npm](https://img.shields.io/npm/v/@openwebclient/playback-steering?color=0969da&label=npm)
![dependencies](https://img.shields.io/badge/dependencies-0-2da44e)
![bundle](https://img.shields.io/badge/dist%20gzip-3.6%20KB-1f883d)
![sideEffects](https://img.shields.io/badge/sideEffects-false-0969da)
![license](https://img.shields.io/badge/license-MIT-6e7781)

**Jump to:** [Quick Start →](#quick-start) · [Player Integrations →](#player-integrations) · [Spec Matrix →](#spec-matrix) · [Benchmark & Footprint →](#benchmark--footprint) · [API →](#api-surface)

</div>

---

## Why This Package Exists

- **Problem:** Streaming teams routinely re-implement **Content Steering** (switching between CDNs mid-playback using a server-provided priority list) and **CMSD** (*Common Media Server Data*, HTTP response headers where CDNs report real-time throughput, round-trip time, and cache hits) inside monolithic player forks.
- **Standard:** HLS (`#EXT-X-CONTENT-STEERING`), DASH (`<ContentSteering>`), and CTA-5006 (`CMSD-Static` / `CMSD-Dynamic`) define portable, vendor-neutral formats for multi-CDN failover.
- **Drop-In Solution:** `@openwebclient/playback-steering` packages the manifest parser, CMSD header parser, and anti-flap failover state machine in **zero runtime dependencies** (`0` `shaka-player`, `0` React/Vue, `sideEffects: false`), so any player can adopt it in one `npm install`.

> [!NOTE]
> All modules ship as tree-shakeable ESM with `exactOptionalPropertyTypes: true` and `0` `any` types.

---

## Quick Start

```bash
npm install @openwebclient/playback-steering
```

```ts
import { createMultiCdnSteeringEngine, parseContentSteeringManifest } from '@openwebclient/playback-steering';

const directive = parseContentSteeringManifest(masterPlaylistText);
const steering = createMultiCdnSteeringEngine({
  pathways: [
    { id: 'CDN-A', baseUrl: 'https://cdn-a.example.com/live', priority: 0 },
    { id: 'CDN-B', baseUrl: 'https://cdn-b.example.com/live', priority: 1 },
  ],
  steeringServerUrl: directive?.serverUri ?? null,
});

const segmentUrl = steering.resolveSegmentUrl('seg-001.m4s');
const { switched, activePathwayId } = steering.recordSegmentSample({
  pathwayId: steering.getActivePathway().id,
  ok: true,
  status: 200,
  ttfbMs: 24,
  cmsdDynamicHeader: 'etp=12000;rtt=18;mb=8000;dl=120',
});
```

---

## Player Integrations

<details>
<summary><strong>1. Shaka Player (network response & request filters)</strong></summary>

```ts
const networkingEngine = player.getNetworkingEngine();
networkingEngine?.registerRequestFilter((_type, request) => {
  const active = steering.getActivePathway();
  const path = new URL(request.uris[0] ?? '').pathname;
  request.uris = [steering.resolveSegmentUrl(path)];
  request.headers['X-CDN-Pathway'] = active.id;
});

networkingEngine?.registerResponseFilter((_type, response) => {
  steering.recordSegmentSample({
    pathwayId: steering.getActivePathway().id,
    ok: response.status >= 200 && response.status < 400,
    status: response.status,
    ttfbMs: response.timeMs,
    cmsdDynamicHeader: response.headers['cmsd-dynamic'] ?? null,
  });
});
```

</details>

<details>
<summary><strong>2. hls.js (custom loader / FRAG_LOADED hook)</strong></summary>

```ts
hls.on(Hls.Events.FRAG_LOADED, (_event, data) => {
  const stats = data.frag.stats;
  steering.recordSegmentSample({
    pathwayId: steering.getActivePathway().id,
    ok: true,
    status: 200,
    ttfbMs: stats.loading.first - stats.loading.start,
    bytes: stats.loaded,
    durationMs: stats.loading.end - stats.loading.first,
  });
});

hls.on(Hls.Events.ERROR, (_event, data) => {
  if (data.details === Hls.ErrorDetails.FRAG_LOAD_ERROR) {
    steering.recordSegmentSample({
      pathwayId: steering.getActivePathway().id,
      ok: false,
      status: data.response?.code ?? 503,
    });
  }
});
```

</details>

<details>
<summary><strong>3. Native &lt;video&gt; + fetch Segment Interceptor</strong></summary>

```ts
async function fetchMediaSegment(relativePath: string): Promise<ArrayBuffer> {
  const pathwayId = steering.getActivePathway().id;
  const startedAt = performance.now();
  const res = await fetch(steering.resolveSegmentUrl(relativePath));

  steering.recordSegmentSample({
    pathwayId,
    ok: res.ok,
    status: res.status,
    ttfbMs: performance.now() - startedAt,
    cmsdDynamicHeader: res.headers.get('CMSD-Dynamic'),
  });
  return res.arrayBuffer();
}
```

</details>

---

## Spec Matrix

| Standard / Feature | Supported Tokens & Fields | Notes |
| --- | --- | --- |
| **HLS Content Steering** | `#EXT-X-CONTENT-STEERING` (`SERVER-URI`, `PATHWAY-ID`) | Returns frozen `ContentSteeringDirective` |
| **DASH Content Steering** | `<ContentSteering>` (`defaultServiceLocation`, `queryBeforeStart`) | Case-insensitive attribute extraction |
| **Steering Manifest JSON** | `VERSION` (`1`), `TTL`, `RELOAD-URI`, `PATHWAY-PRIORITY`, `PATHWAY-CLONING` | Rejects malformed JSON or `VERSION !== 1`; resolves relative `RELOAD-URI` |
| **CTA-5006 `CMSD-Static`** | `br` (encoded bitrate kbps) | Merged with `CMSD-Dynamic` |
| **CTA-5006 `CMSD-Dynamic`** | `etp`, `mb`, `rd`, `rtt`, `dl`, `n` (cache miss) | Dynamic overrides Static; ignores negative/empty values |
| **Circuit-Breaker Hysteresis** | `consecutiveErrorFailover`, `errorThresholdRate`, `cooldownMs`, `recordStall` | Prevents rapid CDN flapping during transient blips |

---

## Benchmark & Footprint

Measured on Node.js v24.2.0 (`packages/playback-steering/benchmarks/steering.bench.ts`):

- **Dist Footprint (5 unminified ESM files):** `7,563` bytes raw / `3,667` bytes gzip (`~3.6 KB`)
- **Runtime Dependencies:** `0`

| Operation | Iterations | Throughput | Latency / op |
| --- | ---: | ---: | ---: |
| `parseContentSteeringManifest` (HLS) | 100,000 | 501,611 ops/sec | 1,994 ns |
| `parseCmsdHeaders` (Static + Dynamic) | 100,000 | 51,744 ops/sec | 19,326 ns |
| `recordSegmentSample` + `resolveSegmentUrl` | 100,000 | 77,683 ops/sec | 12,873 ns |

Reproduce locally:

```bash
npm run build -w @openwebclient/playback-steering
npm run bench -w @openwebclient/playback-steering
```

---

## API Surface

- `createMultiCdnSteeringEngine(options)` — stateful multi-CDN router with EWMA throughput/TTFB scoring, cooldown hysteresis, `TTL` tracking (`isManifestExpired()`), `RELOAD-URI` updates, and `PATHWAY-CLONING` host replacement.
- `parseContentSteeringManifest(manifestText)` — extracts HLS or DASH steering directives.
- `parseCmsdHeaders({ cmsdStatic, cmsdDynamic })` — parses CTA-5006 headers into `CmsdServerHints`.
- `parseSteeringManifestJson(raw)` — validates and normalizes steering server JSON payloads.
- `computeCdnPathwayScore(state, nowMs)` — deterministic `[0, 100+]` pathway health scorer.

---

## Where to Go Next

- **Outreach & Talk Kit:** [OUTREACH.md](./OUTREACH.md) — Demuxed lightning-talk abstract, Video-Dev post, and comparative analysis.
- **Benchmark Script:** [benchmarks/steering.bench.ts](./benchmarks/steering.bench.ts) — runnable micro-benchmark and gzipped dist audit.
- **Repository:** [OpenClient on GitHub](https://github.com/openwebclient/openwebclient) · [Report an Issue](https://github.com/openwebclient/openwebclient/issues)
