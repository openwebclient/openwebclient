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
