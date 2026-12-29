# `@openwebclient/subtitle-ass`

Opt-in lazy WASM `libass` (`JASSUB`) ASS/SSA subtitle renderer bridge with clean DOM fallback.

## Installation

```bash
npm install @openwebclient/subtitle-ass
```

## Exports

- `@openwebclient/subtitle-ass` — `createAssSubtitleRenderer`, `createLazyJassubBridge`, `applySubtitleDelayOffset`, `mergeDualSubtitleCues`, `normalizeMediaSegments`, `buildExternalPlayerUrl`, `PUBLIC_SHAKA_DEMO_STREAMS`, `SAMPLE_ASS_SUBTITLE_TRACK`.
- `@openwebclient/subtitle-ass/assRendererBridge` — Core ASS bridge & timing helpers.
- `@openwebclient/subtitle-ass/lazyJassubLoader` — Zero-upfront-cost dynamic JASSUB loader.
