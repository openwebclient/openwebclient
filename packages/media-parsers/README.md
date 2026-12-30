# `@openwebclient/media-parsers`

Zero-DOM, zero-framework, `sideEffects: false` media parsers for **WebVTT / SRT / ASS** subtitles, binary **BIF** trickplay archives, **M3U/M3U8** IPTV playlists, **privacy-enhanced official YouTube embed** URLs, and **CBZ / EPUB / PDF / ZIP** archives.

Runs identically in **Node >= 22.18**, **Web Workers**, and **browsers** using standard `Uint8Array`, `ArrayBuffer`, `DataView`, `TextDecoder`, and `DecompressionStream`.

> Looking for VAST / VMAP ad XML parsers? Those live in [`@openwebclient/media-ads`](../media-ads/README.md).

## Why Use This Package?

Media players, Jellyfin clients, and comic/e-book readers repeatedly re-implement fragile regexes for subtitle timestamps, binary BIF index tables, and ZIP central directories. `@openwebclient/media-parsers` gives you:

- **Zero DOM or network globals** — no `window`, `document`, `fetch`, or `localStorage`. Safe in Web Workers and SSR.
- **Explicit subpath exports** — import only the parser you need (`sideEffects: false`).
- **Fail-fast binary validation** — rejects truncated BIFs, missing EOF sentinels, corrupted ZIP central directories, and `..` ZIP-slip paths.
- **UTF-8 BOM & XSS hygiene** — strips leading `\uFEFF` from SRT/VTT/ASS files and sanitizes HTML/script tags in subtitle cues and EPUB XHTML.

## Install

```bash
npm install @openwebclient/media-parsers
```

## Subpath Exports & Verified Footprint

Measured directly from compiled ESM output (`dist/*.js`) with `gzip` level 6:

| Subpath | Module | Raw Size | Gzip Size | Key Exports |
| --- | --- | ---: | ---: | --- |
| `@openwebclient/media-parsers` | `dist/index.js` | 656 B | 313 B | Re-exports all parsers & types |
| `@openwebclient/media-parsers/subtitles` | `dist/subtitleParser.js` | 5,355 B | 1,707 B | `detectSubtitleFormat`, `parseSubtitles`, `getActiveCues`, `formatSubtitleStyleCss` |
| `@openwebclient/media-parsers/bif` | `dist/bifParser.js` | 4,471 B | 1,413 B | `BIF_MAGIC`, `parseBif`, `buildBifBuffer` |
| `@openwebclient/media-parsers/m3u` | `dist/parseM3uPlaylist.js` | 2,245 B | 881 B | `parseM3uPlaylist` |
| `@openwebclient/media-parsers/youtube` | `dist/parseYouTubeUrl.js` | 3,085 B | 1,087 B | `parseYouTubeUrl`, `parseYouTubeTimeParam` |
| `@openwebclient/media-parsers/cbz` | `dist/books/cbzDecoder.js` | 2,175 B | 970 B | `decodeCbzArchive` |
| `@openwebclient/media-parsers/epub` | `dist/books/epubPdfDecoders.js` | 5,293 B | 1,786 B | `decodeBookArchive`, `decodeEpubArchive`, `decodePdfDocument` |
| `@openwebclient/media-parsers/zip` | `dist/books/zipReader.js` | 4,760 B | 1,595 B | `parseZipArchive`, `sanitizeZipPath` |

## Usage Examples (Node, Web Workers & Browsers)

### 1. Subtitles (`./subtitles`) — VTT, SRT, ASS/SSA

```ts
import { detectSubtitleFormat, getActiveCues, parseSubtitles } from '@openwebclient/media-parsers/subtitles';

const raw = '\uFEFF1\r\n00:00:01,000 --> 00:00:04,500\r\nHello <b>OpenClient</b>';
const format = detectSubtitleFormat(raw); // 'srt'
const cues = parseSubtitles(raw, format); // [{ id: '1', startSec: 1, endSec: 4.5, text: 'Hello OpenClient' }]
const active = getActiveCues(cues, 2.0);
```

### 2. Binary BIF Trickplay (`./bif`) — Node & Web Worker

```ts
import { buildBifBuffer, parseBif } from '@openwebclient/media-parsers/bif';

// In a Web Worker or Node >= 22.18:
const bifBytes = buildBifBuffer([
  { timestampIndex: 0, data: new Uint8Array([0xff, 0xd8, 0x01]) },
  { timestampIndex: 10, data: new Uint8Array([0xff, 0xd8, 0x02]) },
]);

const parsed = parseBif(bifBytes);
const thumb = parsed.getFrameAt(12.5); // binary search -> frame 1 (JPEG bytes)
```

### 3. M3U / M3U8 IPTV Playlists (`./m3u`)

```ts
import { parseM3uPlaylist } from '@openwebclient/media-parsers/m3u';

const channels = parseM3uPlaylist(m3uText, { httpsOnly: true, maxChannels: 100 });
// Filters javascript:/data: schemes and preserves tvg-id, tvg-logo, group-title
```

### 4. Privacy-Enhanced Official YouTube Embed URLs (`./youtube`)

Tier 2 opt-in helper that normalizes public URLs into official privacy-enhanced `youtube-nocookie.com` iframe embeds; DRM (`@openwebclient/playback-drm`) and Ads (`@openwebclient/media-ads`) remain pluggable composition-root adapters, and operators are responsible for configuring modules and content sources under applicable laws and provider terms:

```ts
import { parseYouTubeUrl } from '@openwebclient/media-parsers/youtube';

const embed = parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?t=1m30s');
// embed?.embedUrl -> 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?enablejsapi=1&rel=0&playsinline=1&modestbranding=1&start=90'
```

### 5. CBZ Comic Archives (`./cbz`)

```ts
import { decodeCbzArchive } from '@openwebclient/media-parsers/cbz';

const result = await decodeCbzArchive(cbzArrayBuffer, { title: 'Issue #1' });
// result.state.pages sorted naturally (page-2 before page-10), __MACOSX ignored
result.revoke(); // revokes allocated ObjectURLs when unmounting
```

### 6. EPUB & PDF Books (`./epub`)

```ts
import { decodeBookArchive, decodeEpubArchive, decodePdfDocument } from '@openwebclient/media-parsers/epub';

// Auto-sniffs %PDF-, EPUB (META-INF/container.xml), or CBZ ZIP:
const book = await decodeBookArchive(fileBytes);
console.log(book.state.format, book.state.pages.length);

// Optional DI adapter for full canvas/vector rendering:
const richPdf = await decodePdfDocument(fileBytes, { pdfjsAdapter: myPdfJsAdapter });
```

### 7. Zero-Dependency ZIP Reader (`./zip`)

```ts
import { parseZipArchive, sanitizeZipPath } from '@openwebclient/media-parsers/zip';

const archive = await parseZipArchive(zipBytes); // supports Stored (0) & Deflate (8)
const opf = await archive.get('OEBPS/content.opf')?.readText();
```

## Migration Snippets for Jellyfin Plugin & Client Authors

- **Trickplay Scrubbing:** Replace custom `DataView` BIF offsets with `parseBif(arrayBuffer).getFrameAt(positionSec)` inside a Web Worker so scrubbing never blocks the main thread.
- **Subtitle Normalization:** Replace ad-hoc `.srt` / `.vtt` / `.ass` regexes with `parseSubtitles(text)` — handles UTF-8 BOMs, CRLF/CR endings, ASS `{\tags}`, and `getActiveCues(cues, timeSec)`.
- **Live TV M3U:** Replace manual `#EXTINF` string splitting with `parseM3uPlaylist(text, { httpsOnly: true })` to enforce scheme safety and channel caps.
- **Comic / E-Book Plugins:** Use `decodeBookArchive(bytes)` to handle CBZ and EPUB uniformly without bundling `jszip` on the client.
