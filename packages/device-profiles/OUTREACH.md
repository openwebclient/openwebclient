<div align="center">

# Smart TV Maintainer Outreach Kit

**Ready-to-use issue/discussion pitches and minimal drop-in examples for Jellyfin Tizen, Jellyfin webOS, and Stremio TV maintainers.**

**Jump to:** [Jellyfin Tizen →](#1-jellyfin-tizen-samsung-smart-tv) · [Jellyfin webOS →](#2-jellyfin-webos-lg-smart-tv) · [Stremio TV & Indie IPTV →](#3-stremio-tv--indie-fastiptv-players)

</div>

---

## 1. Jellyfin Tizen (Samsung Smart TV)

**Target:** `jellyfin/jellyfin-tizen` (Issues / Discussions)

> **Title:** Replace inline `tizen.tvinputdevice` & `webapis.avplay` boilerplate with strict-TS, unit-testable OEM modules

**Pitch:**
Smart TV web clients like `jellyfin-tizen` maintain custom wrappers for `tizen.tvinputdevice.registerKeyBatch` (with Tizen 2.4/3.0 `registerKey` fallback), `webapis.appcommon.setScreenSaver`, `webapis.preview`, and `webapis.avplay` suspend/restore lifecycle.

We extracted these into two zero-framework, MIT-licensed, strict-TypeScript packages (`sideEffects: false`, `0` `any`, `100%` mock-global Node.js unit-tested):
- `@openwebclient/device-profiles` (`20.1 KB` gzip): `registerTizenMediaKeys`, `createScreenWakeLockController`, `createAppLifecycleGuard`, `createTizenPreviewBridge`, and Tizen 3/4 vs. Tizen 5+ capability profiles.
- `@openwebclient/playback-driver-tizen` (`1.5 KB` gzip): `createTizenAvPlayDriver` with seconds-based controls, DRM setup, and fast-fail live wake re-anchoring.

```ts
import { registerTizenMediaKeys, createScreenWakeLockController } from '@openwebclient/device-profiles';
import { createTizenAvPlayDriver } from '@openwebclient/playback-driver-tizen';

const keys = registerTizenMediaKeys();
const wakeLock = createScreenWakeLockController({ tizenAppCommon: webapis.appcommon });
const driver = createTizenAvPlayDriver({ avplay: webapis.avplay, isLive: true, wakeTimeoutMs: 5000 });
```

---

## 2. Jellyfin webOS (LG Smart TV)

**Target:** `jellyfin/jellyfin-webos` (Issues / Discussions)

> **Title:** Drop-in Magic Remote `cursorStateChange` + `keyboardStateChange` & webOS capability bridge

**Pitch:**
LG webOS clients need to coordinate Magic Remote pointer visibility (`cursorStateChange`), system on-screen keyboard state (`keyboardStateChange`), back key (`461`), and background `webkitvisibilitychange` / `pagehide` suspend guards—and unit-testing them in CI without a webOS simulator is usually painful.

`@openwebclient/device-profiles` provides `createLgSystemUiBridge`, `createAppLifecycleGuard`, and `getCurrentDeviceContext` with injectable `documentTarget` / `runtimeGlobal` mocks:

```ts
import { createLgSystemUiBridge, getCurrentDeviceContext } from '@openwebclient/device-profiles';

const ctx = await getCurrentDeviceContext(); // detects webOS / PalmSystem, backKeyCodes: [461, 27, 8]
const lgUi = createLgSystemUiBridge();
const stop = lgUi.start();
```

---

## 3. Stremio TV & Indie FAST/IPTV Players

**Target:** `Stremio/stremio-web` / indie Smart TV web wrappers

> **Title:** Declarative 14-target TV/console capability matrix (`Tizen`, `webOS`, `VIDAA`, `Vizio`, `TitanOS`, `Firebolt`)

**Pitch:**
Instead of scattering `navigator.userAgent` checks for Hisense VIDAA, Vizio SmartCast, TitanOS, Comcast RDK Firebolt, Samsung Tizen, and LG webOS across player and layout code, `@openwebclient/device-profiles` resolves a single frozen `DeviceContext` with calibrated bitrate caps, buffer goals, overscan `safeAreaInsetPx`, and DRM systems.

```ts
import { resolveDeviceContextKey, PLATFORM_PROFILES } from '@openwebclient/device-profiles';

const target = resolveDeviceContextKey({ userAgent: navigator.userAgent, runtimeGlobal: window });
const profile = PLATFORM_PROFILES[target];
console.log(profile.safeAreaInsetPx, profile.playbackProfile.maxBitrateKbps);
```

---

## Where to Go Next

- **Package Docs:** [README.md](./README.md)
- **Tizen AVPlay Driver:** [../playback-driver-tizen/README.md](../playback-driver-tizen/README.md)
