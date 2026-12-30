<div align="center">

# `@openwebclient/playback-core`

Framework-agnostic HTML5 playback resilience toolkit for gap recovery, stall watchdogs, muted autoplay fallback, QoS telemetry, stream engine routing, and Dual-EWMA + BOLA adaptive bitrate control.

[![npm version](https://img.shields.io/npm/v/%40openwebclient%2Fplayback-core?color=blue&label=npm)](https://www.npmjs.com/package/@openwebclient/playback-core)
[![license](https://img.shields.io/badge/license-MIT-green.svg)](https://github.com/openwebclient/openwebclient/blob/main/LICENSE)
[![sideEffects](https://img.shields.io/badge/sideEffects-false-brightgreen.svg)](./package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](./tsconfig.json)

**Jump to:** [The Problem →](#the-problem) · [Installation →](#installation) · [Drop-In Recipes →](#drop-in-recipes) · [Bundle Footprint →](#bundle-footprint) · [API Reference →](#api-reference) · [Where to Go Next →](#where-to-go-next)

</div>

---

## The Problem

HTML5 `<video>` elements on Safari, Smart TVs (Tizen, webOS), and Media Source Extensions (MSE) players routinely fail in production for four predictable reasons:

1. **Micro-gap deadlocks & infinite jump loops:** A `0.2s–0.6s` discontinuity in `video.buffered` freezes playback without firing `error`. Naive gap-jumpers seek repeatedly at the same boundary and lock hardware decoders.
2. **Silent hardware decoder stalls:** Smart TV decoders freeze on `waiting` without ever emitting `stalled` or `error`, leaving viewers on an endless spinner.
3. **Unmuted autoplay rejections:** Strict browser policies throw `NotAllowedError` on `video.play()`; swallowing the rejection leaves the player stuck, while muting unconditionally hurts desktop UX.
4. **Slow manifest hangs & ABR oscillation:** Hanging manifest fetches block startup indefinitely, and naive bitrate pickers thrash between rungs or ignore HDCP (High-bandwidth Digital Content Protection) and TV bitrate caps.

`@openwebclient/playback-core` solves all four with small, tree-shakeable, zero-framework TypeScript primitives (`sideEffects: false`, explicit named exports only).

---

## Installation

```bash
npm install @openwebclient/playback-core
```

> [!NOTE]
> Requires Node.js `>=18.0.0` (or any modern browser bundler supporting ESM and `exports`). Zero React, Vue, or UI framework dependencies.

---

## Drop-In Recipes

### 1. Vanilla `<video>` (Gap Recovery + Stall Watchdog + Autoplay Fallback)

Use this recipe on progressive MP4/WebM or Safari native HLS `<video>` elements to recover from small buffer gaps, detect silent decoder freezes, and fall back to muted autoplay only when required:

```ts
import {
  attemptAutoplayWithFallback,
  createGapJumpGuard,
  createQosTracker,
  createStallWatchdog,
  findBufferedGapJumpTarget,
} from '@openwebclient/playback-core';

const video = document.querySelector('video')!;
const qos = createQosTracker();
const gapGuard = createGapJumpGuard({ maxJumps: 3, windowMs: 10_000 });
const watchdog = createStallWatchdog({
  timeoutMs: 8_000,
  onStallTimeout: (stalledAtSec) => {
    console.warn(`Decoder stalled at ${stalledAtSec}s; triggering recovery`);
    const target = findBufferedGapJumpTarget(video.buffered, video.currentTime, 0.8);
    if (target !== null && gapGuard.allowJump()) {
      qos.recordGapJump(video.currentTime, target);
      video.currentTime = target;
    }
  },
});

video.addEventListener('waiting', () => {
  qos.recordWaiting();
  watchdog.arm(video.currentTime);
});

video.addEventListener('playing', () => {
  watchdog.clear();
  qos.recordPlaying();
});

qos.markLoadStart();
video.src = 'https://cdn.example.com/stream.mp4';
const autoplay = await attemptAutoplayWithFallback(video, { fallbackMutedAutoplay: true });
if (autoplay.mutedFallback) {
  console.info('Started muted after autoplay block:', autoplay.blockedReason);
}
```

### 2. HLS.js (`createStreamEngineRegistry` + `withStreamLoadTimeout`)

Wrap `hls.js` inside an `AdaptiveStreamEngine` plugin so manifest hangs time out cleanly (`StreamLoadTimeoutError`) while non-timeout initialization errors degrade deterministically to native `<video>` HLS (e.g., on Safari):

```ts
import Hls from 'hls.js';
import {
  createStreamEngineRegistry,
  isAdaptiveManifestUrl,
  withStreamLoadTimeout,
  type AdaptiveStreamEngine,
} from '@openwebclient/playback-core';

const hlsJsEngine: AdaptiveStreamEngine = {
  id: 'hls-js',
  canHandle: (src) => Hls.isSupported() && isAdaptiveManifestUrl(src.streamUrl, src.format),
  attach: ({ videoElement, streamUrl }) =>
    new Promise((resolve, reject) => {
      const hls = new Hls({ enableWorker: true });
      hls.on(Hls.Events.MANIFEST_PARSED, () => resolve({ destroy: () => hls.destroy() }));
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) reject(new Error(`HLS fatal error: ${data.details}`));
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(videoElement as HTMLMediaElement);
    }),
};

const registry = createStreamEngineRegistry([hlsJsEngine]);
const video = document.querySelector('video')!;

const { activeEngine, adapter } = await withStreamLoadTimeout(
  registry.attachStream({
    videoElement: video,
    streamUrl: 'https://cdn.example.com/master.m3u8',
    format: 'hls',
    profile: {},
  }),
  12_000,
);
console.info('Attached via:', activeEngine, adapter);
```

### 3. Shaka Player (`createCustomAbrController` Dual-EWMA + BOLA)

Feed segment download timings and rebuffer stalls into `createCustomAbrController` to combine Dual-EWMA (Exponentially Weighted Moving Average) throughput estimation, BOLA (Buffer Occupancy based Lyapunov Algorithm) utility scoring, step-up hysteresis, and HDCP/Smart TV caps:

```ts
import shaka from 'shaka-player';
import {
  createCustomAbrController,
  createStreamEngineRegistry,
  isAdaptiveManifestUrl,
  withStreamLoadTimeout,
} from '@openwebclient/playback-core';

const abr = createCustomAbrController({
  maxBitrateKbps: 12_000,
  hdcpVersion: 'hdcp-2.2',
  switchIntervalMs: 4_000,
  minBufferSec: 4,
  targetBufferSec: 20,
});

const registry = createStreamEngineRegistry([
  {
    id: 'shaka',
    canHandle: (src) => shaka.Player.isBrowserSupported() && isAdaptiveManifestUrl(src.streamUrl, src.format),
    attach: async ({ videoElement, streamUrl }) => {
      const player = new shaka.Player();
      await player.attach(videoElement as HTMLMediaElement);
      await player.load(streamUrl);

      const tracks = player.getVariantTracks().map((t) => ({
        id: t.id,
        bandwidthBps: t.bandwidth,
        height: t.height ?? 0,
        width: t.width ?? undefined,
      }));
      abr.setVariants(tracks);

      // On each segment download / stall, feed telemetry and query abr.chooseVariant(bufferSec)
      const chosen = abr.chooseVariant(12, true);
      if (chosen) {
        const match = player.getVariantTracks().find((t) => t.id === chosen.id);
        if (match) player.selectVariantTrack(match, false);
      }
      return { destroy: () => void player.destroy() };
    },
  },
]);

const video = document.querySelector('video')!;
await withStreamLoadTimeout(
  registry.attachStream({ videoElement: video, streamUrl: 'https://cdn.example.com/manifest.mpd', format: 'dash', profile: {} }),
  15_000,
);
```

---

## Bundle Footprint

Measured on compiled unminified ESM output (`packages/playback-core/dist/*.js`, excluding `__tests__`):

| Module | Raw JS | Gzipped | Purpose |
| :--- | ---: | ---: | :--- |
| `gapRecovery.js` | 899 B | 377 B | Buffered `TimeRanges` gap target finder |
| `playbackResilience.js` | 2,746 B | 977 B | Autoplay fallback, gap-jump guard, stall watchdog |
| `qosTracker.js` | 1,904 B | 563 B | Startup latency, rebuffer, and gap-jump telemetry |
| `streamEngineContract.js` | 2,534 B | 984 B | Priority-ordered engine registry & native fallback |
| `streamLoadTimeout.js` | 203 B | 162 B | Bounded startup timeout wrapper & error guard |
| `streamLoader.js` | 1,930 B | 605 B | High-level `attachStreamToVideo` helper |
| `nativeTextTracks.js` | 2,684 B | 965 B | Native `<video>` `TextTrack` selection & pipeline reset |
| `abr/createCustomAbrController.js` | 6,562 B | 2,080 B | Dual-EWMA + BOLA + HDCP/CMSD ABR controller |
| **Total Package (`dist/*.js`)** | **20,362 B** | **7,261 B** | **Full tree-shakeable ESM surface** |

> [!TIP]
> Because `package.json` declares `"sideEffects": false`, bundlers such as Vite, Rollup, and esbuild tree-shake unused modules down to sub-kilobyte slices.

---

## API Reference

<details>
<summary><strong>1. <code>findBufferedGapJumpTarget(buffered, currentTime, gapJumpToleranceSec?)</code></strong> — Find safe seek target across micro-gaps</summary>

Scans a `TimeRanges`-compatible object (`BufferedTimeRangesLike`). Returns `null` if `currentTime` is already inside a buffered range (`>= start && < end - 0.05`) or if no forward range starts within `gapJumpToleranceSec` (default `0.8` seconds). Otherwise returns `Number((earliestStart + 0.02).toFixed(3))`.

</details>

<details>
<summary><strong>2. <code>createGapJumpGuard(options?)</code></strong> — Sliding-window cap preventing infinite gap-jump loops</summary>

- **Options:** `{ maxJumps?: number; windowMs?: number; now?: () => number }` (defaults: `maxJumps = 3`, `windowMs = 10_000`).
- **Methods:**
  - `allowJump(): boolean` — Evicts timestamps older than `windowMs`, returns `false` if `maxJumps` is reached, otherwise records the timestamp and returns `true`.
  - `reset(): void` — Clears recorded jump timestamps immediately.

</details>

<details>
<summary><strong>3. <code>createStallWatchdog(options)</code></strong> — Bounded timer for silent decoder stalls</summary>

- **Options:** `{ timeoutMs?: number; onStallTimeout: (stalledAtSec: number) => void }`.
- **Methods:**
  - `arm(currentTimeSec: number): void` — Arms a single-shot timer if `timeoutMs > 0` and not already armed.
  - `clear(): void` — Cancels any pending watchdog timer.

</details>

<details>
<summary><strong>4. <code>attemptAutoplayWithFallback(video, options?)</code></strong> — Policy-aware <code>play()</code> with optional muted retry</summary>

- **Options:** `{ eventBus?: EventBus | null; fallbackMutedAutoplay?: boolean }`.
- **Returns:** `Promise<AutoplayAttemptResult>` (`{ started, mutedFallback, blockedReason }`).
- Emits `video:autoplay-blocked` on rejection and `video:autoplay-muted-fallback` when muted retry succeeds.

</details>

<details>
<summary><strong>5. <code>createQosTracker(options?)</code></strong> — Startup latency, rebuffer, and gap-jump metrics</summary>

- **Options:** `{ eventBus?: EventBus | null }`.
- **Methods:** `markLoadStart()`, `setActiveEngine(engine)`, `recordGapJump(from, to)`, `recordWaiting()`, `recordPlaying()`, `snapshot(): QosMetrics`.
- Emits `player:gap-jumped`, `playback:gap-jumped`, `video:waiting`, `playback:stall`, `video:playing`, and `playback:recovered`.

</details>

<details>
<summary><strong>6. <code>createCustomAbrController(options?)</code></strong> — Dual-EWMA + BOLA + HDCP/CMSD ABR</summary>

- **Options:** `{ defaultBandwidthBps?, maxBitrateKbps?, hdcpVersion?, safetyFactor?, minBufferSec?, targetBufferSec?, switchIntervalMs?, fastHalfLifeSec?, slowHalfLifeSec?, eventBus?, now? }`.
- **Methods:** `setVariants(variants)`, `segmentDownloaded(deltaTimeMs, numBytes, cmsdMaxBitrateKbps?)`, `recordRebufferStall()`, `setHdcpVersion(hdcp)`, `getBandwidthEstimateBps()`, `chooseVariant(bufferLevelSec, force?)`, `getTelemetry()`, `reset()`.
- Enforces `switchIntervalMs` hysteresis on step-ups (bypassable with `force = true`) while allowing immediate emergency step-downs when `bufferLevelSec < minBufferSec`.

</details>

<details>
<summary><strong>7. <code>createStreamEngineRegistry(initialEngines?)</code></strong> — Priority-ordered transport plugin registry</summary>

- **Methods:** `register(engine)`, `listEngines()`, `selectEngine(source)`, `attachStream(context)`.
- Tries matching engines in registration order and falls back to `NATIVE_HTML5_STREAM_ENGINE` unless an engine throws `StreamLoadTimeoutError` (which is rethrown immediately).

</details>

<details>
<summary><strong>8. <code>withStreamLoadTimeout(task, timeoutMs)</code></strong> — Bounded startup deadline guard</summary>

- Races `task` against `timeoutMs` and rejects with `StreamLoadTimeoutError` (`isStreamLoadTimeoutError(err) === true`) on expiry.
- Non-positive or non-finite `timeoutMs` values disable the timer and return `task` directly. Default constant: `DEFAULT_STREAM_LOAD_TIMEOUT_MS = 20_000`.

</details>

---

## Where to Go Next

- **Package source & tests:** Browse [`packages/playback-core/src/`](./src/) for implementation details and unit tests covering gap-jump loop caps, stall watchdogs, autoplay fallback, ABR hysteresis, and stream load timeouts.
- **Repository root:** See the [OpenWebClient repository](https://github.com/openwebclient/openwebclient) for sibling packages (`@openwebclient/playback-drm`, `@openwebclient/playback-driver-shaka`, `@openwebclient/playback-driver-html`) and full workbench demos.
