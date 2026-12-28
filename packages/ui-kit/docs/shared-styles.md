<div align="center">

# `@openwebclient/ui-kit` — Shared Constructable Stylesheets

**Deduplicate repeating Shadow DOM `<style>` RAM across Web Components with graceful legacy WebView fallback.**

[**← UI-Kit README**](../README.md)

</div>

---

**Problem Solved:** Cloning large `<style>` blocks inside every `<sbc-media-card>` or repeating tile duplicates CSSOM memory linearly per instance. `adoptSharedStyles()` caches one `CSSStyleSheet` per component key across all ShadowRoots.

## API Contract

- **`adoptSharedStyles(root, key, css, SheetCtor?) => boolean`**
  - When `root.adoptedStyleSheets` and `CSSStyleSheet.prototype.replaceSync` are supported, creates and caches a single `CSSStyleSheet` per `key` in a module `Map`, attaches it idempotently to `root.adoptedStyleSheets`, and returns `true`.
  - On older WebViews or SSR mocks without constructable stylesheets, inserts a single `<style data-shared-key="...">` fallback node (idempotent per `key`) and returns `false`.
- **`clearSharedStyleCache()` / `getSharedStyleCacheSize()`** — deterministic cleanup and cache-size diagnostics for tests and memory audits.
- **Automatic `SBC_INTERACTIVE_CSS` Deduplication (`ensureShadowRoot`)** — `baseElement.ts` adopts `'sbc-interactive'` once per ShadowRoot via `adoptSharedStyles`, eliminating inline CSS template copies across `ui-kit`, `ui-catalog`, `ui-player`, `ui-live`, `ui-books`, `ui-music`, and `ui-admin`.

## Shared UI Constants, Primitive Styles, & Chrome Bridges

- **`@openwebclient/ui-kit/styles`** exports `SBC_UI_CONSTANTS` (boot delay `180ms`, toast dismiss `5000ms`, `40px` hit-target minimum, `KEYFRAME_LIVE_PULSE`, storage/data-attr keys), `SBC_SHARED_PRIMITIVE_CSS`, and `SBC_SHELL_BASE_CSS`.
- **Shared Chrome Bridges (`chrome/shellBridge.ts`, `chrome/actionFeedback.ts`)** export `SHELL_LAYOUT_MODE_OPTIONS`, `resolveSideNavBinding`, `syncShellDisplayLayout`, `createNotificationAutoDismiss`, `handleShellNavUtilityAction`, `mountElement`, and `createActionFeedback` for zero-duplication consumption across Workbench and composer SPAs.

