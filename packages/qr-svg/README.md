# `@openwebclient/qr-svg`

![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Bundle Size](https://img.shields.io/badge/bundle-%3C%204%20KB-blue)
![Side Effects](https://img.shields.io/badge/sideEffects-false-success)

Zero-dependency, pure-TypeScript deterministic SVG QR generator safe for Cloudflare Workers, Edge runtimes, Node.js SSR, and browsers—with no `canvas`, `pngjs`, or CJS bloat.

## Install

```bash
npm install @openwebclient/qr-svg
```

## Quick-Connect / Edge SSR Example

```ts
import { renderQrSvg } from '@openwebclient/qr-svg';

export default {
  fetch(request: Request): Response {
    const url = new URL(request.url);
    const code = url.searchParams.get('code') ?? 'PAIR-4291';
    const svg = renderQrSvg(`https://pair.example.com/?code=${code}`, {
      sizePx: 192,
      fg: '#0f172a',
      bg: '#ffffff',
    });

    return new Response(svg, {
      headers: { 'content-type': 'image/svg+xml; charset=utf-8' },
    });
  },
};
```

## API

- `renderQrSvg(payload: string, options?: RenderQrSvgOptions): string` — returns a self-contained inline `<svg>` string with `role="img"` and `aria-label="QR Code"`.
- `generateQrMatrix(payload: string, size?: number): (0 | 1)[][]` — returns the deterministic binary matrix (`size >= 21`, default `25`).
