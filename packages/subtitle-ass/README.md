<div align="center">

# `@openwebclient/subtitle-ass`

**Opt-in lazy WASM `libass` (`JASSUB`) ASS/SSA subtitle renderer bridge with `0 B` upfront bundle cost, `±ms` delay sync, and Smart TV DOM fallback.**

![npm](https://img.shields.io/npm/v/@openwebclient/subtitle-ass?color=0969da&label=npm)
![jassub](https://img.shields.io/badge/upfront%20WASM-0%20B-2da44e)
![bundle](https://img.shields.io/badge/dist%20gzip-3.2%20KB-1f883d)
![sideEffects](https://img.shields.io/badge/sideEffects-false-0969da)
![license](https://img.shields.io/badge/license-MIT-6e7781)

**Jump to:** [Quick Start →](#quick-start) · [Bundle-Cost Comparison →](#bundle-cost-comparison-eager-vs-lazy-jassub) · [Player Integrations →](#player-integrations) · [Lifecycle & TV Fallback →](#lifecycle-font-cleanup--smart-tv-checklist) · [Benchmark & Footprint →](#benchmark--footprint) · [API →](#api-surface)

</div>

---

## Why This Package Exists

- **Problem:** Anime and self-hosted web players face a brutal trade-off: bundling `libass`/`JASSUB` eagerly bloats initial JS/WASM by hundreds of kilobytes for non-anime users, while naive WebVTT fallbacks break styled `.ass`/SSA signs, karaoke, and `\an8` typesetting.
- **Zero-Upfront Isolation:** `@openwebclient/subtitle-ass` isolates `createLazyJassubBridge`, `createLazyJassubLoader`, and `createAssSubtitleRenderer` into a single drop-in package (`sideEffects: false`, **0** `jassub`/`shaka-player` dependencies, **0 B** WASM loaded until an `.ass`/`.ssa` track is actually selected).

> [!NOTE]
> All modules ship as tree-shakeable ESM with `exactOptionalPropertyTypes: true`, `0` `any` types, and idempotent worker/font cleanup.

---

## Quick Start

```bash
npm install @openwebclient/subtitle-ass
```

```ts
import {
  createLazyJassubBridge,
  SAMPLE_ASS_SUBTITLE_TRACK,
} from '@openwebclient/subtitle-ass';

const bridge = await createLazyJassubBridge({
  video: videoElement,
  workerUrl: '/vendor/jassub-worker.js',
  wasmUrl: '/vendor/jassub-worker.wasm',
  fonts: ['/fonts/DejaVuSans.ttf'],
  loadConstructor: async () => (await import('jassub')).default,
  onDispose: () => revokeFontBlobUrls(),
});

bridge.loadAssTrack(SAMPLE_ASS_SUBTITLE_TRACK);
bridge.setDelayOffsetMs(-250); // Shift subtitles 250ms earlier
bridge.syncTime(videoElement.currentTime);
```

---

## Bundle-Cost Comparison (Eager vs. Lazy JASSUB)

| Strategy | Non-ASS Route Initial JS/WASM | ASS Track Activated | Smart TV (`lowMemoryMode: true`) |
| --- | --- | --- | --- |
| **Eager `import JASSUB from 'jassub'`** | Hundreds of KB + WASM worker init | Immediate | High OOM risk on 512 MB–1 GB TVs |
| **`@openwebclient/subtitle-ass`** | **`0 B` JASSUB / `0 B` WASM** (`3.2 KB` gzip bridge) | Coalesced dynamic `import()` on demand | Skips WASM (`dom-fallback`), `0 B` heap |

---

## Player Integrations

<details>
<summary><strong>1. Native &lt;video&gt; + 60fps Overlay Resize &amp; ±ms Sync</strong></summary>

```ts
const bridge = await createLazyJassubBridge({
  video: videoEl,
  workerUrl: '/vendor/jassub-worker.js',
  wasmUrl: '/vendor/jassub-worker.wasm',
  loadConstructor: async () => (await import('jassub')).default,
});

const onTimeUpdate = () => bridge.syncTime(videoEl.currentTime);
const resizeObserver = new ResizeObserver(() => bridge.resize?.());

videoEl.addEventListener('timeupdate', onTimeUpdate);
resizeObserver.observe(videoEl);

// Reclaim WASM heap when switching to a WebVTT/SRT track without destroying the bridge:
bridge.reclaim?.();
```

</details>

<details>
<summary><strong>2. Shaka Player / hls.js Community Plugin Hook</strong></summary>

```ts
import { createLazyJassubBridge, PUBLIC_SHAKA_DEMO_STREAMS } from '@openwebclient/subtitle-ass';

const demo = PUBLIC_SHAKA_DEMO_STREAMS[0];
const bridge = await createLazyJassubBridge({
  video: videoEl,
  lowMemoryMode: isConstrainedSmartTv,
  loadConstructor: async () => (await import('jassub')).default,
});

// Only load ASS track when user selects an .ass/.ssa text track in Shaka or hls.js
if (selectedTrack.mimeType === 'text/x-ass') {
  bridge.loadAssTrack(demo.sampleAssTrack);
}
```

</details>

<details>
<summary><strong>3. Jellyfin / Anime Web Player Helpers (MediaSegments, Dual Subs, External Players)</strong></summary>

```ts
import {
  applySubtitleDelayOffset,
  buildExternalPlayerUrl,
  mergeDualSubtitleCues,
  normalizeMediaSegments,
} from '@openwebclient/subtitle-ass';

const skipSegments = normalizeMediaSegments(jellyfinMediaSegments); // 100ns ticks -> seconds
const dualLine = mergeDualSubtitleCues('English line', '日本語ライン');
const shiftedCues = applySubtitleDelayOffset(vttCues, +500);
const mpvHref = buildExternalPlayerUrl('mpv', streamUrl);
```

</details>

---

## Lifecycle, Font Cleanup & Smart TV Checklist

- **Rapid Track Switching:** `loadAssTrack(next)` disposes any active WASM worker *before* instantiating the next track and catches factory/parse errors cleanly without leaking workers.
- **Font Attachment Cleanup:** Pass `onDispose` to `createLazyJassubBridge` to revoke `URL.createObjectURL` font blobs or free attached `ArrayBuffer` references idempotently on teardown.
- **Memory Reclamation (`reclaim()` vs `destroy()`):** Call `reclaim()` when switching away from an `.ass` track to free WASM heap while keeping the bridge reusable; call `destroy()` on player unmount for idempotent permanent teardown.
- **Smart TV Fallback:** Passing `lowMemoryMode: true` skips `loadConstructor()` (`0` calls) and returns `backend: 'dom-fallback'` immediately.
- **Non-Finite Time Guard:** `syncTime(NaN)` / `syncTime(Infinity)` are ignored and `setDelayOffsetMs()` clamps offsets to `[-30_000, +30_000]` ms.

---

## Benchmark & Footprint

Measured on Node.js (`packages/subtitle-ass/benchmarks/subtitleAss.bench.ts`):

- **Cold-Start JASSUB Bytes Loaded (non-ASS / `lowMemoryMode`):** `0 B`
- **Dist Footprint (3 unminified ESM files):** `8,508` bytes raw / `3,234` bytes gzip (`~3.2 KB`)

| Operation | Iterations | Throughput | Latency / op |
| --- | ---: | ---: | ---: |
| `bridge.loadAssTrack` (rapid switch) | 50,000 | 16,399,266 ops/sec | 61 ns |
| `applySubtitleDelayOffset` (2 cues) | 100,000 | 14,238,337 ops/sec | 70 ns |
| `normalizeMediaSegments` (2 segments) | 100,000 | 13,405,873 ops/sec | 75 ns |
| `mergeDualSubtitleCues` | 100,000 | 7,449,737 ops/sec | 134 ns |

Reproduce locally:

```bash
npm run build -w @openwebclient/subtitle-ass
node packages/subtitle-ass/benchmarks/subtitleAss.bench.ts
```

---

## API Surface

- `createLazyJassubBridge(options)` — On-demand `JASSUB` loader + `LibassSubtitleBridge` adapter with `lowMemoryMode` and `onDispose` font cleanup.
- `createLazyJassubLoader(loadConstructor)` — Coalescing, retryable, reclaimable dynamic constructor loader (`load`, `reclaim`, `isLoaded`).
- `createAssSubtitleRenderer(options)` / `createAssRendererBridge(options)` — Dependency-injected `libass` bridge (`loadAssTrack`, `syncTime`, `resize`, `setDelayOffsetMs`, `reclaim`, `isDisposed`, `destroy`).
- `applySubtitleDelayOffset(cues, offsetMs)` — Shifts `SubtitleCue[]` timestamps with `0` floor clamping.
- `mergeDualSubtitleCues(primary, secondary)` — Joins dual-language subtitle lines cleanly.
- `normalizeMediaSegments(segments)` — Converts Jellyfin 10.10+ 100ns-tick `/MediaSegments` into `{ label, startSec, endSec }`.
- `buildExternalPlayerUrl(player, streamUrl)` — Builds `vlc://`, `mpv://`, and `infuse://` deep links.
- Constants: `SAMPLE_ASS_SUBTITLE_TRACK`, `PUBLIC_SHAKA_DEMO_STREAMS`.

---

## Where to Go Next

- **Benchmark Script:** [benchmarks/subtitleAss.bench.ts](./benchmarks/subtitleAss.bench.ts) — runnable micro-benchmark, cold-start `0 B` proof, and gzipped dist audit.
- **Repository:** [OpenClient on GitHub](https://github.com/openwebclient/openwebclient) · [Report an Issue](https://github.com/openwebclient/openwebclient/issues)
