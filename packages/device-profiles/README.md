<div align="center">

# `@openwebclient/device-profiles`

**14-target Smart TV, console, and browser capability profiles, OEM hardware bridges, and mock-global test contracts in strict TypeScript.**

![npm](https://img.shields.io/npm/v/@openwebclient/device-profiles?color=0969da&label=npm)
![dependencies](https://img.shields.io/badge/dependencies-1-2da44e)
![bundle](https://img.shields.io/badge/dist%20gzip-20.1%20KB-1f883d)
![sideEffects](https://img.shields.io/badge/sideEffects-false-0969da)
![license](https://img.shields.io/badge/license-MIT-6e7781)

**Jump to:** [Quick Start →](#quick-start) · [14-Device Matrix →](#14-device-capability-matrix) · [OEM Hardware Hooks →](#oem-hardware-hooks) · [Mock-Global Testing →](#mock-global-testing-guide) · [Outreach Kit →](./OUTREACH.md)

</div>

---

## Why This Package Exists

- **Problem:** Smart TV web apps (Jellyfin Tizen/webOS, Stremio TV, Emby, indie FAST/IPTV players) repeatedly rewrite fragile, untyped OEM glue: Samsung Tizen remote key registration, LG webOS Magic Remote pointer bridges, **overscan safe-area** insets (the outer screen margin older TVs crop off), wake-lock guards, and per-TV **EME DRM** (*Encrypted Media Extensions*, browser-native content protection) capability checks.
- **Standard:** Instead of scattering `if (navigator.userAgent.includes('Tizen'))` checks across UI and player code, resolve a single frozen `DeviceContext` capability profile at startup and inject OEM globals (`tizen`, `webOS`, `VIZIO`, `__firebolt`) behind small structural interfaces.
- **Drop-In Solution:** `@openwebclient/device-profiles` ships 14 declarative hardware profiles and 8 dependency-injected OEM bridges in strict ESM TypeScript (`0` `any`, `0` wildcard `export *`, `sideEffects: false`).

> [!NOTE]
> Every OEM hook accepts explicit mock globals (`tvInputDevice`, `documentTarget`, `wakeLockApi`, `runtimeGlobal`), so you can unit-test Samsung, LG, Hisense, Vizio, and RDK Firebolt flows in Node.js without a physical TV.

---

## Quick Start

```bash
npm install @openwebclient/device-profiles
```

### 10-Line Samsung Tizen Setup

```ts
import {
  createAppLifecycleGuard,
  createScreenWakeLockController,
  getCurrentDeviceContext,
  registerTizenMediaKeys,
} from '@openwebclient/device-profiles';

const device = await getCurrentDeviceContext();
const keys = registerTizenMediaKeys(); // MediaPlay, MediaPause, MediaStop, etc.
const wakeLock = createScreenWakeLockController();
const lifecycle = createAppLifecycleGuard({ onSuspend: () => void wakeLock.release() });
lifecycle.start();
await wakeLock.acquire();
```

### 10-Line LG webOS Setup

```ts
import { createLgSystemUiBridge, getCurrentDeviceContext } from '@openwebclient/device-profiles';

const device = await getCurrentDeviceContext();
const lgUi = createLgSystemUiBridge();
const stopLg = lgUi.start();

// React to Magic Remote pointer & LG system on-screen keyboard visibility
console.log(device.backKeyCodes, lgUi.getState()); // [461, 27, 8], { pointerActive, helperArrowsVisible, keyboardOpen }
```

---

## 14-Device Capability Matrix

| Target (`DeployedDevice`) | Class | Manufacturer | Max Bitrate | Buffer Goal | Safe-Area Inset | Back Key Codes | DRM Systems | Input Modalities |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `desktop-web` | `browser` | Desktop | 16,000 Kbps | 30s | 0 px | `[27]` | Widevine, FairPlay, PlayReady | pointer, keyboard, mouse |
| `mobile-web` | `browser` | Mobile | 8,000 Kbps | 20s | 0 px | `[27]` | Widevine, FairPlay | touch, pointer, keyboard |
| `tizen` | `smart-tv` | Samsung (Tizen 5+ / 3–4) | 6,000 / 4,500 Kbps | 12s / 10s | 32 px | `[10009, 27, 8]` | Widevine, PlayReady | spatial, keyboard |
| `webos` | `smart-tv` | LG (webOS) | 6,000 Kbps | 12s | 32 px | `[461, 27, 8]` | Widevine, PlayReady | spatial, pointer, keyboard |
| `vidaa` | `smart-tv` | Hisense (VIDAA) | 4,500 Kbps | 10s | 32 px | `[27, 8, 461]` | Widevine | spatial, keyboard |
| `vizio` | `smart-tv` | Vizio (SmartCast) | 5,000 Kbps | 12s | 32 px | `[27, 8]` | Widevine | spatial, keyboard |
| `sky` | `smart-tv` | Sky (STB / TV) | 6,500 Kbps | 14s | 36 px | `[27, 8]` | Widevine, PlayReady | spatial, keyboard |
| `titanos` | `smart-tv` | TitanOS | 5,500 Kbps | 12s | 32 px | `[27, 8, 461]` | Widevine | spatial, keyboard |
| `firebolt` | `smart-tv` | Comcast / RDK | 10,000 Kbps | 18s | 40 px | `[27, 8, 461]` | Widevine, PlayReady | spatial, keyboard |
| `vewd` | `smart-tv` | Vewd OS | 5,500 Kbps | 12s | 36 px | `[27, 8, 461]` | Widevine, PlayReady | spatial, keyboard |
| `fetchtv` | `smart-tv` | FetchTV | 6,000 Kbps | 14s | 36 px | `[27, 8]` | Widevine, PlayReady | spatial, keyboard |
| `claro` | `smart-tv` | Claro (STB) | 5,500 Kbps | 12s | 36 px | `[27, 8]` | Widevine, PlayReady | spatial, keyboard |
| `playstation` | `console` | Sony (PS4 / PS5) | 15,000 Kbps | 24s | 40 px | Gamepad (`Circle`) | Widevine, PlayReady | gamepad, spatial, keyboard |
| `xbox` | `console` | Microsoft (Xbox) | 15,000 Kbps | 24s | 40 px | Gamepad (`B`) | PlayReady, Widevine | gamepad, spatial, keyboard |

> [!TIP]
> You can also import frozen declarative profiles synchronously via `PLATFORM_PROFILES['tizen']` or `DEVICE_CONTEXT_GETTERS['webos']()` without running user-agent probes, and validate unknown strings with `isDeployedDevice(value)` and `isClientClass(value)`.

---

## OEM Hardware Hooks

| Export | Purpose | OEM / Fallback Path |
| :--- | :--- | :--- |
| `registerTizenMediaKeys` | Registers Samsung remote playback keys (`MediaPlay`, `MediaPause`, `MediaStop`, etc.) | `registerKeyBatch` → per-key `registerKey` (Tizen 2.4/3.0) → safe no-op |
| `createTizenPreviewBridge` | Serializes & publishes 16:9 Samsung Smart Hub preview shelves | `webapis.preview.setPreviewData` → `TIZEN_PREVIEW_API_UNAVAILABLE` |
| `createLgSystemUiBridge` | Tracks LG Magic Remote `cursorStateChange` & `keyboardStateChange` | DOM `document` events → `documentTarget` injection |
| `createScreenWakeLockController` | Keeps TV screen awake during playback with `visibilitychange` re-acquire | Tizen `webapis.appcommon.setScreenSaver` → W3C `navigator.wakeLock` |
| `createAppLifecycleGuard` | Normalizes background suspend & foreground resume | `visibilitychange`, `webkitvisibilitychange`, `pagehide`, `window.focus` |
| `createOemNetworkListener` | Monitors TV online/offline transitions | Samsung `webapis.network` (codes `1`/`4` vs `2`/`5`) → `navigator.onLine` |
| `createTtsEngine` | Screen-reader announcements for TV accessibility | Custom OEM TTS bridge → `window.speechSynthesis` → no-op |
| `createRemoteFeatureFlagSync` | TTL + ETag cached remote feature flags with offline fallback | `fetch` with ETag `304` support |

---

## Mock-Global Testing Guide

Every probe and OEM hook accepts an explicit mock target so your CI suite never touches real `globalThis`:

```ts
import assert from 'node:assert/strict';
import {
  getCurrentDeviceContext,
  registerTizenMediaKeys,
  resolveDeviceContextKey,
} from '@openwebclient/device-profiles';

// 1. Test capability detection without mutating navigator.userAgent or window
assert.equal(resolveDeviceContextKey({ runtimeGlobal: { __firebolt: {} } }), 'firebolt');
const tizen4 = await getCurrentDeviceContext({ userAgent: 'SMART-TV; Tizen 4.0' });
assert.equal(tizen4.isAnOldDevice, true);
assert.equal(tizen4.playbackProfile.lowMemoryMode, true);

// 2. Test Tizen legacy per-key fallback when registerKeyBatch throws
const calls: string[] = [];
const reg = registerTizenMediaKeys({
  keys: ['MediaPlay', 'MediaStop'],
  tvInputDevice: {
    registerKeyBatch: () => { throw new Error('NOT_SUPPORTED'); },
    registerKey: (k) => calls.push(k),
  },
});
assert.deepEqual(calls, ['MediaPlay', 'MediaStop']);
reg.unregister();
```

---

## Where to Go Next

- **Hardware AVPlay Driver:** Pair with [`@openwebclient/playback-driver-tizen`](../playback-driver-tizen/README.md) for legacy Tizen 3/4 `webapis.avplay` playback and live wake re-anchoring.
- **Maintainer Outreach Kit:** Copy-paste pitches and integration examples for Jellyfin Tizen, Jellyfin webOS, and Stremio TV in [OUTREACH.md](./OUTREACH.md).
- **Source & Issues:** [openwebclient/openwebclient](https://github.com/openwebclient/openwebclient)
