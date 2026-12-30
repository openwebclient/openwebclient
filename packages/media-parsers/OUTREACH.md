# `@openwebclient/media-parsers` — OSS Launch & Outreach Kit

Vendor-neutral launch drafts for [`@openwebclient/media-parsers`](./README.md).

## 1. `r/jellyfin` Post Draft

**Title:** I extracted our zero-DOM media parsers (BIF trickplay, VTT/SRT/ASS, M3U, CBZ/EPUB/ZIP) into a tiny standalone TypeScript package (`@openwebclient/media-parsers`)

**Body:**
If you're building a 3rd-party Jellyfin web/TV/mobile client or plugin, you've probably written the same `DataView` BIF trickplay parser, SRT/VTT/ASS regexes, or M3U `#EXTINF` splitter more than once.

We packaged `@openwebclient/media-parsers` as a standalone, zero-DOM, `sideEffects: false` ESM library (`881 B`–`1.78 KB` gzipped per subpath):
- `./bif` (`1.41 KB` gz): binary `.bif` parser & builder with binary-search `getFrameAt(sec)`
- `./subtitles` (`1.71 KB` gz): WebVTT, SRT, and ASS/SSA parser (UTF-8 BOM safe, strips XSS/ASS tags)
- `./m3u` (`881 B` gz): `#EXTM3U` / `#EXTINF` parser with scheme filtering
- `./cbz`, `./epub`, `./zip`: zero-dependency comic/e-book decoders using Web `DecompressionStream`

Runs identically in Node >= 22.18, Web Workers, and browsers. MIT licensed.

## 2. Jellyfin Dev Channels (Matrix / Discord)

> Hey folks — we just packaged `@openwebclient/media-parsers` (MIT, zero-DOM, `sideEffects: false`) with standalone subpaths for BIF trickplay (`1.4 KB` gz), VTT/SRT/ASS (`1.7 KB` gz), M3U (`0.9 KB` gz), and CBZ/EPUB/ZIP (`1.0–1.8 KB` gz). Works in Web Workers and Node >= 22.18 with zero `jszip` or DOM dependencies. Happy to take feedback on edge cases from client/plugin authors!

## 3. Show HN Draft

**Title:** Show HN: `@openwebclient/media-parsers` – Zero-DOM TypeScript parsers for BIF, VTT/SRT/ASS, M3U, CBZ, and EPUB (~1–2 KB gzipped)

**Comment:**
We needed media parsers that run identically in Smart TV browsers, Web Workers, and Node >= 22.18 without pulling in `jszip` or DOM globals. Each subpath is tree-shakeable (`sideEffects: false`) and tested against a malformed binary/text corpus (truncated BIFs, BOM-prefixed SRT/VTT/ASS, corrupted ZIP central directories, ZIP-slip traversal).

## 4. Indie Comic / E-Book Reader & Web Player Repos

- Highlight `@openwebclient/media-parsers/zip` (`1.60 KB` gz) + `@openwebclient/media-parsers/cbz` (`970 B` gz) + `@openwebclient/media-parsers/epub` (`1.79 KB` gz) as a drop-in, zero-dependency replacement for `jszip` when reading Stored (`0`) and Deflate (`8`) archives via `DecompressionStream('deflate-raw')`.
