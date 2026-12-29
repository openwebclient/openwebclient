# `@openwebclient/playback-driver-html`

Zero-Shaka standard HTML5 `<video>` element playback driver with gap-jump and stall recovery.

## Install

```bash
npm install @openwebclient/playback-driver-html
```

## Exports

- `createVideoElementDriver` — Resilient HTML5/adaptive video element driver backed by `@openwebclient/playback-core`.
- `registerNativeVideoDriver` — Registers `createVideoElementDriver` as the default driver in `@openwebclient/media-core/driverRegistry`.
