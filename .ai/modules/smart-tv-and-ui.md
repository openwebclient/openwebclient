---
description: Smart TV runtime hygiene, RTL CSS logical properties, Cinema-Grade UI craft, and cold-start UX patterns
---

# Smart TV, RTL & UI Craft Guidelines

- **Legacy Smart TV & Defensive Error Hygiene (`MUST` / `SHOULD`):**
  - Assign `this.cause = cause` explicitly on `Error` subclasses (`HttpApiError`) rather than relying solely on ES2022 `super(message, { cause })`.
  - Zero silent empty `catch {}` blocks in production code; guard untrusted iterables and handle empty user collections gracefully.
  - Log non-critical background enrichment failures (`watch-history`, `skip-cues`, `presence`) via `console.warn` and expected `BEX-*` gates via `info` — never `console.error`.
  - Use RTL-safe CSS logical properties (`inset-inline-start`/`end`, `border-inline-start`), viewport-clamped overlays, universal `BaseElement` disconnect teardown, and `createViewportReclaimer` focus-pinned reclamation.
- **Cold-Start UX, Cinema-Grade UI Craft & Verified Onboarding (`MUST` / `SHOULD`):**
  - Never guess or fabricate manual cloud/web UI wizard buttons in docs — verify official docs and spell out every screen/field/cue explicitly.
  - Reuse `@openwebclient/ui-kit` cold-start primitives (`<sbc-cold-start-banner>`, `<sbc-before-after-card>`, `<sbc-audit-trace-panel>`), apply RFC-001 §10.8 Cinema-Grade UI Craft (adaptive nav chrome, neutral `#0b0c10` surfaces + hairline inner rims, monochrome `1.75px`-stroke SVGs, hidden DevTools, `0.00 CLS` motion), and end docs with **Where to Go Next** footers.
  - Pair Before-vs-After comparative analysis (including trade-offs) with assumption-stated `$/yr`, `eng-hrs/yr`, and concrete operational metrics (RAM ceiling, `0.00 CLS`, gzip bundle size) in adoption docs and demos.
