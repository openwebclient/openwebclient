<div align="center">

# How-To — AI-Assisted Development (`openwebclient`)

**RFC-standard single-entrypoint multi-tool workflow, teardown procedure, zero-framework Smart TV guardrails, and anti-atrophy comprehension habits for `openwebclient`.**

[![Data Class: public-oss](https://img.shields.io/badge/Data%20Class-public--oss-22c55e.svg)](#2-repo-specific-workflows-and-smart-tv-guardrails)
[![RFC-005](https://img.shields.io/badge/UI%20Spec-RFC--005%20%2B%2016%20TV%20Invariants-0ea5e9.svg)](#2-repo-specific-workflows-and-smart-tv-guardrails)

**Jump to:** &nbsp; [**← Docs Hub**](../README.md) &nbsp;·&nbsp; [**1. Single Entrypoint & Teardown →**](#1-single-entrypoint-operating-model-and-session-teardown) &nbsp;·&nbsp; [**2. Smart TV & UI Guardrails →**](#2-repo-specific-workflows-and-smart-tv-guardrails) &nbsp;·&nbsp; [**3. Comprehension Habits →**](#closing-the-codebase-comprehension-gap-5-anti-atrophy-habits)

</div>

---

## 1. Single-Entrypoint Operating Model and Session Teardown

**Rule #1 — One Active Interactive Window (Never 3 Open TUIs on One Repo):** Do **not** keep `agy`, `opencode`, and `gemini` interactive sessions open at the same time against the same repository working copy. Concurrent interactive writers cause context fragmentation and Git working-tree collisions.

- **Default entrypoint is `agy` (Antigravity):** Keep one `agy` session for planning, architecture, and cross-repo orchestration.
- **Pattern A — Headless Delegation (Default, Zero Window Switching):** Stay inside `agy` and invoke `$0` one-shot commands (`opencode run -m opencode/deepseek-v4.1-flash-free "..."` or `gemini -p "..."`) like a linter for bounded `public-oss` mechanical subtasks.
- **Pattern B — Sequential Single-Window Handoff:** For an extended `$0` mechanical sprint, close or idle `agy`, open **one** `opencode` session in that terminal (auto-loads `AGENTS.md` and `build-once-gov` MCP tools `rfc_score` and `check_changeset`), and exit `opencode` (`/exit` or `Ctrl+C`) before resuming `agy`.

### End-of-Session Teardown Procedure

1. Exit your active interactive CLI (`Ctrl+C` or `/exit`) and confirm workspace `HANDOFF.md` captures open PRs and next steps.
2. Stop idle local background daemons (`gemini` CLI is stateless and exits automatically):

```bash
pkill -x ollama 2>/dev/null || true
opencode service stop 2>/dev/null || pkill -f "opencode serve" 2>/dev/null || true
pgrep -fl "ollama serve|opencode serve" || echo "Clean teardown: 0 daemons running"
```

---

## 2. Repo-Specific Workflows and Smart TV Guardrails

Because `openwebclient` is **`public-oss`**, use **`agy`** for multi-package architecture (`ui-kit` + `platform` + `ui-player`) and offload single-component docs/tests to **`$0` `OpenCode`** (`opencode run -m opencode/deepseek-v4.1-flash-free "..."`) or **`Gemini CLI`** (`gemini -p "..."`).

- **Zero React/Vue:** Never add framework runtimes; keep components strict-TS Custom Elements inheriting shared primitives from `packages/ui-kit`.
- **Smart TV & Modality Discipline:** Isolate OEM/device checks inside `packages/platform`, preserve ES2017 `./legacy` builds, prefer mount-once patch-in-place (`PatchableElement`) over `innerHTML` wipes, and verify both D-pad LRUD and pointer modalities.
- **Verification Before Push:** Run `npm run typecheck && npm run lint && npm run build && npm run build:legacy && npm run test:coverage:gate`, attach unlisted `2×N` Before/After screenshots on UI PRs, and never push directly to `main`.

---

## Closing the Codebase Comprehension Gap (5 Anti-Atrophy Habits)

1. **Orient on the Spine Before Prompting:** Spend 3 minutes in [`CODEBASE_TOUR.md`](../../CODEBASE_TOUR.md) before opening a session so you direct the architectural boundary.
2. **Require Plain-English *What Changed & Why* (`RFC-001 Section 15.2.1`):** Never merge opaque diffs—verify problem, root cause, and invariant links in PR descriptions.
3. **Trace One Vertical Call Chain per Feature:** Follow one command or UI interaction from entrypoint -> contract/port -> implementation -> behavioral test.
4. **Own One Adversarial Sad-Path Probe:** Personally read or author at least one failure test (`403`, `409`, `exit 1`, malformed input, or focus trap) per PR.
5. **Enforce Single-Screen Modularity (`<= 150` LOC, `RFC-001 Section 7.5`):** Keep files readable on one screen with clear `Guard -> Setup -> Compute -> Return` phases.

---

## Where to Go Next

- **Status:** You have the single-entrypoint workflow, teardown commands, and Smart TV AI guardrails.
- **Next Logical Steps:** [**⚡ Agent Setup →**](../agent-setup.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](../../CODEBASE_TOUR.md) &nbsp;·&nbsp; [**← Docs Hub**](../README.md)
