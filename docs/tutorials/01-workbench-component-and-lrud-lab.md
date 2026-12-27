<div align="center">

# Tutorial 01 — Workbench Component & LRUD Modality Lab

**A 15-minute hands-on lab: compile the 14-package library, boot the Workbench locally, inspect Shadow DOM elements, and verify keyboard/D-pad LRUD navigation.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Time: 15 min](https://img.shields.io/badge/Lab%20Time-15%20min-0ea5e9.svg)](#step-1--install-build-and-run-tests)

**Jump to:** &nbsp; [**← Docs Hub**](../README.md) &nbsp;·&nbsp; [**Step 1: Build & Test →**](#step-1--install-build-and-run-tests) &nbsp;·&nbsp; [**Step 2: Inspect LRUD & Details →**](#step-2--boot-workbench-and-inspect-modality-fsm) &nbsp;·&nbsp; [**Step 3: Governance Gates →**](#step-3--run-rfc-001-and-coverage-gates)

</div>

---

## Step 1 — Install, Build, and Run Tests

```bash
npm ci
npm run build
npm run build:legacy
npm test
```

Observe that `dist-lib/` (modern ESM) and `dist-legacy/` (ES2017 for Chromium 53–70 Smart TVs) compile from the same strict TypeScript sources with zero React or Vue dependencies.

## Step 2 — Boot Workbench and Inspect Modality FSM

```bash
npm run dev:edge
```

Open the local Workbench in Chrome, press Arrow keys (D-pad spatial LRUD focus ring activates) and then move your mouse (pointer modality switches cleanly), click any catalog card to inspect `<sbc-content-details>`, and open the Player view to inspect `<sbc-video-player>`.

## Step 3 — Run RFC-001 and Coverage Gates

```bash
npm run typecheck
npm run lint
npm run test:coverage:gate
```

---

## Where to Go Next

- **Status:** Tutorial 1 of 1 complete.
- **Next Logical Steps:** [**🤖 AI Operator Playbook →**](../how-to/ai-assisted-development.md) &nbsp;·&nbsp; [**🏛️ Layered Architecture →**](../explanation/architecture.md) &nbsp;·&nbsp; [**← Docs Hub**](../README.md)
