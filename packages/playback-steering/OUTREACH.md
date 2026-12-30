# `@openwebclient/playback-steering` — OSS Outreach Kit

Vendor-neutral launch materials for **OpenClient** (`@openwebclient/playback-steering`).

---

## 1. Demuxed / Mile-High Video Lightning-Talk Abstract

**Title:** *Sub-4 KB Spec-Compliant CTA-5006 + Content Steering in Strict TypeScript*

**Abstract (150 words):**
Every multi-CDN video team eventually writes the same fragile 400 lines of glue code: parsing `#EXT-X-CONTENT-STEERING` or `<ContentSteering>`, decoding `CMSD-Dynamic` headers (`etp`, `rtt`, `mb`, `dl`), tracking `TTL` and `RELOAD-URI`, and building a failover circuit breaker that doesn't flap between CDNs on a single 503. Most open-source implementations are locked inside monolithic players like Shaka or hls.js.

`@openwebclient/playback-steering` extracts the entire CTA-5006 + Content Steering state machine into a standalone, zero-dependency ESM package (`~3.6 KB` gzipped, `sideEffects: false`, strict TypeScript with `0` `any`). In this lightning talk, we'll walk through the pathway-scoring formula, `PATHWAY-CLONING` host replacement, anti-flap hysteresis, and how to drop it into Shaka, `hls.js`, or a plain `fetch` loop in 10 lines.

---

## 2. Video-Dev Slack / Discord Post

Hey folks — we just packaged our standalone **CTA-5006 CMSD + Content Steering** engine as a zero-dependency npm package: `@openwebclient/playback-steering`.

- **What it does:** Parses HLS `#EXT-X-CONTENT-STEERING`, DASH `<ContentSteering>`, steering JSON (`VERSION: 1`, `TTL`, `RELOAD-URI`, `PATHWAY-PRIORITY`, `PATHWAY-CLONING`), and `CMSD-Static`/`CMSD-Dynamic` (`br`, `etp`, `mb`, `rd`, `rtt`, `dl`, `n`).
- **Failover engine:** EWMA throughput/TTFB scoring + consecutive-error & error-rate circuit breaker with cooldown hysteresis.
- **Footprint:** `0` runtime dependencies, `~3.6 KB` gzipped (`dist/`), `sideEffects: false`, strict TS.
- **Works with:** Shaka Player, `hls.js`, dash.js, or native `<video>` + `fetch`.

Repo & quick-start: https://github.com/openwebclient/openwebclient/tree/main/packages/playback-steering

---

## 3. Show HN / TypeScript Post

**Show HN: Zero-dependency TypeScript engine for Multi-CDN Video Content Steering (CTA-5006)**

If you stream HLS or DASH across multiple CDNs, you usually either lock yourself into a specific player's built-in steering or hand-roll failover logic that flaps when a single edge POP hiccups.

We extracted `@openwebclient/playback-steering` from OpenClient so any player (Shaka, `hls.js`, or native `fetch`) can use spec-compliant Content Steering + CTA-5006 CMSD telemetry with 0 runtime dependencies (~3.6 KB gzipped).

---

## 4. Comparative Summary vs. Manual Player Steering Code

| Dimension | Ad-Hoc Player Glue Code | `@openwebclient/playback-steering` |
| --- | --- | --- |
| **Runtime Dependencies** | Coupled to Shaka / hls.js / app store | `0` dependencies (`sideEffects: false`) |
| **Bundle Footprint** | Bundled inside player fork | `7.6 KB` raw / `3.6 KB` gzipped |
| **CMSD Header Parsing** | Often regex-only for `etp` | Full `br`, `etp`, `mb`, `rd`, `rtt`, `dl`, `n` with NaN/negative guards |
| **Content Steering JSON** | `PATHWAY-PRIORITY` only | `VERSION`, `TTL` expiry, relative `RELOAD-URI`, `PATHWAY-CLONING` |
| **Anti-Flap Hysteresis** | Ad-hoc timers | Configurable `cooldownMs`, `consecutiveErrorFailover`, `errorThresholdRate`, stall backoff |
| **Per-Segment Overhead** | Varies | `~12.9 µs` (`77,683 ops/sec`) |
