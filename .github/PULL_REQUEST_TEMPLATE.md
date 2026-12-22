## PR Checklist

> **Architecture / Contract Gate:** New components, DeviceContext capability additions, or event contract changes must go through design / TDD review before implementation.

- [ ] **Overview Added**
- [ ] **Issue / Ticket Linked**
- [ ] **Description Write-up Completed** (decisions, investigations, rejected approaches, and system impact)
- [ ] **Testing Instructions Added** (reproducible against the deployed ephemeral preview URL, not just `localhost`)
- [ ] **Unit & Integration Tests Added / Updated**
- [ ] **Zero React / Zero Vue Invariant Preserved** (plain JS + Web Components + event-based/reactive primitives only)

## Linked Issue / Ticket

- Closes #

## Overview

<!-- One-line summary of what this PR changes. -->

## Description

<!-- What changed, why, investigations performed, approaches rejected, and system-level impact. -->

## Reviewer Roles

- **Major Reviewer (Domain Expert):** `@handle` — Verify happy & sad testing instructions on the deployed preview + deep architecture review.
- **Minor Reviewer:** `@handle` — Code review (clarity, naming, docs, accessibility).

## Testing Instructions

**Deployed Ephemeral Preview URL:** `https://<preview-host>/` *(automatically backfilled by `build-once-gov sync-preview` once the PR preview deploys; client-side PRs fail `check-changeset` if this placeholder remains unreplaced)*
**Build Provenance Manifest:** `https://<preview-host>/version.json` *(confirm `commitSha` matches PR head)*

### Happy Paths
1. Open the deployed preview URL above and verify target switching across Desktop Browser, Smart TV, and Game Console profiles.

### Sad Paths / Edge Cases
1. Verify error handling, missing asset `404`s, or unauthorized preview gating behavior.

## Before & After Visual Evidence

<!-- Required for UI / layout / theme PRs (RFC-005). Host PNGs externally (e.g., public GitHub Gist raw URLs verified HTTP 200); NEVER commit `.png` files into Git. -->

| Surface / State | Before (`origin/main`) | After (this PR) |
| :--- | :--- | :--- |
| Desktop (`1280×820`) | ![Before Desktop](https://gist.githubusercontent.com/...) | ![After Desktop](https://gist.githubusercontent.com/...) |
| Mobile (`390×844`) | ![Before Mobile](https://gist.githubusercontent.com/...) | ![After Mobile](https://gist.githubusercontent.com/...) |

## Operational Readiness Checklist

<!-- Universal Operational Readiness Floor (4-item baseline) -->

- [ ] **1. Build, Typecheck, Lint & Test Suite Pass:** `npm run typecheck && npm run lint && npm run build && npm test` and `npm run quality:check` pass with zero failures after the final edit.
- [ ] **2. Constrained-Device & Bundle Budgets Verified:** `npm run bench:tv` stays within gzip budgets (`<= 55 KB` core+platform, `<= 230 KB` full library) with zero leaked media decoders, observers, or listeners.
- [ ] **3. Live Preview & Interactive Verification:** Deployed preview verified over HTTPS (`version.json` SHA matches PR head, `0` console/HTTP `>= 400` errors, `0px` horizontal overflow across `320px–1920px`, Pointer + LRUD + Gamepad verified).
- [ ] **4. Publish Safety, Privacy & AI Review Gate (`RFC-004`):** Zero tracked secrets, PII, workstation paths, or committed PNGs; any AI-assisted code reviewed line-by-line by the PR author and verified post-edit.
