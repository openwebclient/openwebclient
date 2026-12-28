<div align="center">

# 4-Tier UI Verification Gate Runbook

**Sculta-inspired boundary, cross-feature matrix, real CDP pointer drag, and Light/Dark Shadow DOM WCAG contrast verification via `@openwebclient/platform/ui-verification-gate`.**

**Jump to:** &nbsp; [**← `@openwebclient/platform` README**](../packages/platform/README.md) &nbsp;·&nbsp; [**← Docs Hub**](./README.md) &nbsp;·&nbsp; [**Testing & CI →**](./how-to/testing-and-ci.md)

</div>

---

## Purpose

Synthetic Tier 1 DOM clicks miss real browser regressions: `320px` overflow, zero/min/max slider edges, `prefers-reduced-motion` / `forced-colors` breakage, cross-feature state leaks (`tv-720p -> slider drag -> light-mode -> shadow-dom border`), and low-contrast Shadow DOM surfaces. `@openwebclient/platform/ui-verification-gate` provides a strict-typed, dependency-injected 4-tier verification gate and pure CDP builders so downstream apps and CI runners enforce all four tiers uniformly.

---

## 4-Tier Workflow

| Tier | Scope | Enforced Invariants |
| :--- | :--- | :--- |
| **Tier 1** | Happy Paths | Every `route` renders `expectSelector` with `expectText`. |
| **Tier 2** | Boundary & Media | `minWidthPx >= 320`, `zeroValue === 0`, finite `min < max` slider bounds, `prefers-reduced-motion`, `forced-colors`, optional `prefers-color-scheme`. |
| **Tier 3** | Cross-Feature Matrix | Ordered multi-feature transitions (`fromState -> action -> toState`, e.g., `tv-720p -> slider drag -> light-mode -> shadow-dom border`). |
| **Tier 4** | Real CDP + WCAG | Deterministic `Input.dispatchMouseEvent` drag sequences (`mousePressed`, interpolated `mouseMoved`, `mouseReleased`) + Light/Dark Shadow DOM contrast (`>= 4.5` normal text, `>= 3.0` large text / UI borders). |

---

## Config & API Example

```ts
import {
  buildMediaEmulationParams,
  formatFourTierUiGateMarkdown,
  runFourTierUiVerificationGate,
  type FourTierUiGateRunner,
  type FourTierUiGateSpec,
} from '@openwebclient/platform/ui-verification-gate';

const spec: FourTierUiGateSpec = {
  schemaVersion: '1.0',
  targetUrl: 'https://preview.example.com',
  tier1: [{ id: 'home', route: '/', expectSelector: 'sbc-side-nav', expectText: 'OpenClient' }],
  tier2: {
    minWidthPx: 320,
    zeroValue: 0,
    minMax: [0, 100],
    prefersReducedMotion: 'reduce',
    forcedColors: 'active',
    prefersColorScheme: 'light',
  },
  tier3Matrix: [
    { id: 'tv-slider-light', fromState: 'tv-720p', action: 'drag+light-mode', toState: 'shadow-dom-border' },
  ],
  tier4Drags: [
    { id: 'seek-slider', selector: 'sbc-slider', startX: 40, startY: 20, endX: 240, endY: 20, steps: 6, expectedMinValue: 50, expectedMaxValue: 100 },
  ],
  tier4Contrast: [
    { id: 'light-title', mode: 'light', selector: 'sbc-card::part(title)', foreground: '#0f172a', background: '#ffffff' },
    { id: 'dark-border', mode: 'dark', selector: 'sbc-card::part(border)', foreground: '#94a3b8', background: '#0b0c10', isLargeOrUi: true },
  ],
};

// Inject your CDP session / Playwright runner implementing FourTierUiGateRunner:
const report = await runFourTierUiVerificationGate(spec, cdpRunner);
console.log(formatFourTierUiGateMarkdown(report));
if (!report.ok) process.exit(report.exitCode);
```

Direct CDP helpers exported from `@openwebclient/platform`:
- `buildCdpPointerDragSequence(startX, startY, endX, endY, steps)`
- `buildMediaEmulationParams(tier2Boundary)`
- `computeWcagContrastRatio(fgHexOrRgb, bgHexOrRgb)`
- `assertLightDarkShadowContrast(samples)`

---

## Failure Handling & Error Codes

`runFourTierUiVerificationGate()` never throws on tier or runner failures; it returns `FourTierUiGateReport` (`ok: false`, `exitCode: 1`) with deduplicated `errorCodes`:

| Error Code | Cause | Resolution |
| :--- | :--- | :--- |
| `INVALID_SPEC` | Wrong `schemaVersion`, non-HTTP(S) `targetUrl`, empty tier list, or `steps < 1`. | Fix the input `FourTierUiGateSpec` before invoking the gate. |
| `TIER1_HAPPY_PATH_FAILED` | Route/selector or text assertion returned `{ ok: false }`. | Inspect live route hydration and selector changes. |
| `TIER2_BOUNDARY_FAILED` | `minWidthPx < 320`, `zeroValue !== 0`, `min >= max`, or media emulation failed. | Restore `320px` floor, clamped `min/max`, or CSS media query rules. |
| `TIER3_MATRIX_FAILED` | Cross-feature transition broke layout, state, or Shadow DOM border. | Reproduce the exact `fromState -> action -> toState` sequence over CDP. |
| `TIER4_CDP_DRAG_FAILED` | Pointer drag failed or `observedValue` fell outside `[expectedMinValue, expectedMaxValue]`. | Verify pointer capture/drag listeners and slider bounds. |
| `TIER4_CONTRAST_FAILED` | Light/Dark contrast ratio below `4.5:1` (text) or `3.0:1` (large/UI). | Update `@openwebclient/ui-tokens` surface/text tokens. |
| `INVALID_COLOR_INPUT` | Malformed, out-of-range, or fully transparent color string. | Ensure `getComputedStyle()` resolves opaque `#hex` or `rgb()/rgba()`. |
| `RUNNER_ERROR` | Injected `FourTierUiGateRunner` threw an unclassified error. | Check Chromium/CDP transport health and timeouts. |

---

## Rollback Notes

This module is additive and side-effect-free (`packages/platform/src/testing/` + `./ui-verification-gate` subpath export). To roll back without affecting runtime components:
1. Remove `./ui-verification-gate` consumers and revert `packages/platform/src/testing/` + `packages/platform/src/index.ts` re-export.
2. Restore the previous `packages/platform/package.json` version and `TV_BUDGETS_GZIP_KB.fullLibrary60Components` in `scripts/benchmark-tv-budgets.ts`.

---

## Where to Go Next

- [**`@openwebclient/platform` README →**](../packages/platform/README.md) · [**Testing & CI Guide →**](./how-to/testing-and-ci.md) · [**Docs Hub →**](./README.md)
