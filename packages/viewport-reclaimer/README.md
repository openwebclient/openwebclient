# `@openwebclient/viewport-reclaimer`

![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Gzip Size](https://img.shields.io/badge/gzip-%E2%89%A4%202%20KB-blue)
![Side Effects](https://img.shields.io/badge/sideEffects-false-success)

Zero-dependency `IntersectionObserver`-driven offscreen GPU/media bitmap reclaim and rehydration controller. Prevents OOM crashes on Smart TVs, iOS Safari PWAs, and infinite-scroll image/video catalogs without adopting a full media framework.

## Before / After Decoded-Bitmap Memory

| Scenario | Decoded `<img>` / `<video>` Textures | Behavior |
|---|---|---|
| Without reclaimer (500-card catalog) | All 500 offscreen bitmaps retained in GPU memory | High OOM risk on 512 MB–1 GB TVs & iOS WebKit |
| With `@openwebclient/viewport-reclaimer` | Only viewport + `rootMargin` band decoded | Offscreen nodes dehydrate after hysteresis delay, restore on scroll-back |

## Install

```bash
npm install @openwebclient/viewport-reclaimer
```

## Usage

```ts
import { createViewportReclaimer } from '@openwebclient/viewport-reclaimer';

const reclaimer = createViewportReclaimer({
  rootMargin: '320px 0px',
  reclaimDelayMs: 1200,
});

const unobserve = reclaimer.observe(cardEl, {
  onEnter: () => {
    imgEl.src = imgEl.dataset.src ?? '';
  },
  onLeave: () => {
    imgEl.removeAttribute('src');
  },
  isPinned: () => cardEl.matches(':focus-within'),
});

// Clean teardown on unmount
unobserve();
```
