# `@openwebclient/media-ads` — OSS Launch & Outreach Kit

Vendor-neutral launch drafts for [`@openwebclient/media-ads`](./README.md).

## 1. Video-Dev Slack / Discord (`#ads`, `#ssai`, `#shaka`, `#videojs`)

> Hey folks — we extracted our zero-DOM TypeScript ad stack into `@openwebclient/media-ads` (MIT, `sideEffects: false`, 0 runtime DOM/XML dependencies):
> - `./vast` (`1.39 KB` gz): VAST 3.0/4.x linear parser, `<Wrapper>` chain beacon merging, `HH:MM:SS` & `%` `skipoffset`
> - `./vmap` (`836 B` gz): VMAP 1.0 pre/mid/post-roll schedule parser
> - `./ssai` (`623 B` gz): bidirectional content ↔ stitched stream timeline math + unwatched mid-roll seek-lock
> - `./adBreakManager` (`984 B` gz): quartile beacon deduplication & skip countdowns
> - `./pal`, `./adapters`: optional DI wrappers for Google PAL, OMID, IMA, and TrueX with clean-room fallbacks for Smart TVs & Web Workers.
>
> Runs identically in Node >= 22.18, Web Workers, Edge Workers, and browsers. Would love edge-case feedback from anyone maintaining FAST-channel or IPTV players!

## 2. FAST-Channel & IPTV Maintainer Note

If your player or manifest proxy stitches SCTE-35 / SSAI ad pods or fetches VAST/VMAP tags inside a Web Worker or Edge Worker, `@openwebclient/media-ads` eliminates `DOMParser` / `@xmldom/xmldom` dependencies and handles overlapping/subsumed SSAI ranges without double-counting ad duration.

## 3. Show HN / `r/javascript` / `r/typescript` Draft

**Title:** Show HN: `@openwebclient/media-ads` – Zero-DOM VAST 3/4, VMAP 1.0, and SSAI timeline math in 5.79 KB gzipped

**Body:**
Existing npm VAST/VMAP packages (`vast-client`, `vmap`) rely on browser `DOMParser` or Node XML polyfills and omit SSAI content-to-stream timeline math. We packaged `@openwebclient/media-ads` in strict, zero-DOM TypeScript (`sideEffects: false`, 7 subpath exports) so indie video players, FAST-channel forks, and Edge Workers get VAST/VMAP parsing, wrapper-chain merging, SSAI seek-lock math, and quartile deduplication without DOM globals.
