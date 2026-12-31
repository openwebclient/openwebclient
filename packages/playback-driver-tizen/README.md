<div align="center">

# `@openwebclient/playback-driver-tizen`

**Zero-Shaka, strict-TypeScript Samsung Tizen `webapis.avplay` hardware playback driver with seconds-based controls and live wake re-anchoring.**

![npm](https://img.shields.io/npm/v/@openwebclient/playback-driver-tizen?color=0969da&label=npm)
![dependencies](https://img.shields.io/badge/dependencies-1-2da44e)
![bundle](https://img.shields.io/badge/dist%20gzip-1.5%20KB-1f883d)
![sideEffects](https://img.shields.io/badge/sideEffects-false-0969da)
![license](https://img.shields.io/badge/license-MIT-6e7781)

**Jump to:** [Quick Start →](#quick-start) · [Suspend & Wake Lifecycle →](#suspend--wake-lifecycle) · [Mock-Global Testing →](#mock-global-testing-guide) · [API Surface →](#api-surface)

</div>

---

## Why This Package Exists

- **Problem:** Legacy Samsung Smart TVs (Tizen 3 and Tizen 4) ship older Chromium WebViews where **MSE** (*Media Source Extensions*, JavaScript-driven video buffering) is unreliable or memory-starved. Apps must fall back to Samsung's native `webapis.avplay` C++ pipeline—which uses millisecond seek/time APIs, throws `INVALID_STATE` on redundant `stop()`/`close()` calls, and hangs indefinitely on dead sockets when a TV wakes from standby during a live stream.
- **Standard:** Wrap `webapis.avplay` behind a clean, seconds-based async driver with explicit `TizenAvPlayApiLike` dependency injection, automatic `INVALID_STATE` cleanup, and fast-fail `prepareAsync` timeouts on wake.
- **Drop-In Solution:** `@openwebclient/playback-driver-tizen` ships in **1.5 KB gzip** with `0` `shaka-player`, `0` React/Vue, `0` `any`, and `sideEffects: false`.

> [!NOTE]
> Pair with [`@openwebclient/device-profiles`](../device-profiles/README.md) (`createAppLifecycleGuard`) to automatically suspend on TV backgrounding and re-anchor live streams to the live edge on wake.

---

## Quick Start

```bash
npm install @openwebclient/playback-driver-tizen @openwebclient/device-profiles
```

```ts
import { createAppLifecycleGuard } from '@openwebclient/device-profiles';
import { createTizenAvPlayDriver } from '@openwebclient/playback-driver-tizen';

const driver = createTizenAvPlayDriver({
  avplay: globalThis.webapis?.avplay ?? null,
  lifecycleGuard: createAppLifecycleGuard(),
  isLive: true,
  wakeTimeoutMs: 5000,
  onLiveWakeReanchor: async (url) => `${url}?edge=live`,
});

await driver.load('https://cdn.example.com/live.m3u8', {
  type: 'PLAYREADY',
  licenseServer: 'https://drm.example.com/playready',
});
driver.play();
```

---

## Suspend & Wake Lifecycle

| Stream Mode | On `suspend()` | On `restore()` (TV Wake) | Failure Handling |
| :--- | :--- | :--- | :--- |
| **VOD** (`isLive: false`) | Calls `avplay.suspend()` (or `pause()` on older firmware); emits `avplay:suspended` | Calls `avplay.restore(url, timeMs, false)` (or `play()` fallback); emits `avplay:restored` | Swallows firmware state mismatch safely |
| **Live** (`isLive: true`) | Suspends handle and records state | Closes stale socket, calls `onLiveWakeReanchor(url)`, re-opens with `wakeTimeoutMs` fast-fail `prepareAsync`, and resumes `play()`; emits `avplay:live-reanchored` | Closes handle and emits `avplay:wake-failed` + `avplay:error` (`WAKE_REANCHOR_FAILED`) |

---

## Mock-Global Testing Guide

You can test full Tizen 3–8 AVPlay lifecycles, DRM configuration, and live wake timeouts in Node.js without a Samsung TV:

```ts
import assert from 'node:assert/strict';
import { createTizenAvPlayDriver } from '@openwebclient/playback-driver-tizen';

const driver = createTizenAvPlayDriver({
  avplay: {
    open: () => {},
    setListener: () => {},
    prepareAsync: (ok) => ok(),
    play: () => {},
    pause: () => {},
    seekTo: () => {},
    stop: () => {},
    close: () => {},
  },
});

await driver.load('https://cdn.example.com/vod.mp4');
driver.seekToSec(30);
assert.equal(driver.getCurrentTimeSec(), 30);
driver.destroy();
```

---

## API Surface

- `createTizenAvPlayDriver(options?)` — Creates a frozen `TizenAvPlayDriver` (`available`, `load`, `play`, `pause`, `seekToSec`, `suspend`, `restore`, `stop`, `destroy`, `getCurrentTimeSec`).
- **Types:** `TizenAvPlayApiLike`, `TizenAvPlayDriver`, `TizenAvPlayDrmConfig`, `TizenAvPlayListener`, `TizenLifecycleGuardLike`.

---

## Where to Go Next

- **OEM Profiles & TV Hooks:** [`@openwebclient/device-profiles`](../device-profiles/README.md)
- **Maintainer Outreach Kit:** [OUTREACH.md](../device-profiles/OUTREACH.md)
- **Source & Issues:** [openwebclient/openwebclient](https://github.com/openwebclient/openwebclient)
