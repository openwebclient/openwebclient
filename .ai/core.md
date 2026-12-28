<div align="center">

# AGENTS.md — OpenWebClient Shared Browser Components

**AI agent operating contract for zero-framework strict-TypeScript Custom Elements (`sbc-*`), capability contracts, media plugins, and granular `@openwebclient/*` packages.**

**Jump to:** &nbsp; [**🏠 README →**](./README.md) &nbsp;·&nbsp; [**🗺️ Codebase Tour →**](./CODEBASE_TOUR.md) &nbsp;·&nbsp; [**🎬 Demo →**](./DEMO.md) &nbsp;·&nbsp; [**🏗️ Architecture →**](./docs/explanation/architecture.md)

</div>

---

## Governing Standards & Mechanical Invariants

Follow **RFC-001** through **RFC-007** (`bbcawodu/engineering-rfcs`) across every edit:

- **Zero-Framework & Zero-Platform-Awareness (`MUST`):** Zero `react` or `vue` imports; zero `navigator.userAgent`, `window.tizen`, `window.webOS`, `window.VIZIO`, `window.Hisense`, or raw `fetch()` / `eval()` inside `components/` or `views/`. Read state exclusively through `select*` selectors.
- **Strict TypeScript & Modularity (`MUST`):** Zero `: any`, `@ts-*` suppressions, non-null `!` assertions outside tests, or unvalidated `as` casts outside quarantined boundaries; `<= 150 LOC` soft / `<= 250 LOC` hard ceiling per non-test file; one exported class per file; barrel `index.ts` in every source directory; RFC-001 §7.5 contract JSDoc and phase-separated blank lines.
- **Package Inspectability, Filesystem Bijection & Build Targets (`MUST` / `SHOULD`):** Every granular `@openwebclient/*` package lives under `packages/<pkg>/` (`packages/ui-catalog/src/account/SbcAuthGate.ts` → `@openwebclient/ui-catalog`) using bare `@openwebclient/*` cross-package imports. Keep `.nvmrc` aligned with `package.json` `"engines"`, preserve `"src"` + `.d.ts.map` + `"@openclient/source"` in every workspace `package.json`, and wire new Custom Elements in `src/components/registry.ts` and `src/components/lazyGroupLoaders.ts`.
  - `npm run build:lib` emits `packages/*/dist/` and `dist-lib/` (modern ES2022).
  - `npm run build:legacy` emits `dist-legacy/` (ES2017 for legacy Smart TVs).
  - `npm run build` compiles the library and bundles the Component Workbench into `dist/`.
- **AI Governance & Zero-Stub/Zero-Fabrication Discipline (`MUST` — RFC-004):** Never claim build, test, or deploy checks pass without running them *after* the final edit; zero unimplemented `TODO: implement` / `Not implemented` stubs in production code; zero fabricated URLs, benchmarks, or UI labels; keep blocking CI gates strictly deterministic and irreversible actions human-gated.

## Required Verification Before Completing Changes

```bash
npm run typecheck && npm run lint && npm run build && npm run build:legacy && npm test && npm run test:coverage:gate && npm run bench:tv && npm run publish:plan && npm run quality:check && npm run context:check
```

## Editing this file

This file is **generated**. Edit `.ai/core.md` (always-loaded, `<= 16,384` bytes) or `.ai/modules/*.md` (on-demand), then run `npm run context:sync`. `AGENTS.md`, `CLAUDE.md`, and `GEMINI.md` are identical generated adapters; `npm run context:check` fails on drift.
