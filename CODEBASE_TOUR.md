<div align="center">

# Codebase Tour — `openwebclient` (`shared-browser-client-components`)

**10-minute guided map across all 15 `@openwebclient/*` packages, 65 zero-framework Web Components, spatial LRUD/pointer modality FSM, and playback/DRM/ad stacks.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Live Workbench](https://img.shields.io/badge/Live-Workbench%20↗-22c55e.svg)](https://openwebclient-workbench.web.app/)

**Jump to:** &nbsp; [**← Root README**](./README.md) &nbsp;·&nbsp; [**📚 Docs Hub →**](./docs/README.md) &nbsp;·&nbsp; [**🏛️ Architecture →**](./docs/explanation/architecture.md) &nbsp;·&nbsp; [**🤖 AI Playbook →**](./docs/how-to/ai-assisted-development.md) &nbsp;·&nbsp; [**🎬 Demo →**](./DEMO.md)

</div>

---

## Read These 7 Load-Bearing Source Areas in Order

| Step | Area | Path | What to Look For |
| :-: | :--- | :--- | :--- |
| **1** | Reactive Core | [`packages/core/src/`](./packages/core/src/) | Selector-only reactive store, EventBus plugins, DI HTTP client, i18n/RTL |
| **2** | Platform & LRUD | [`packages/platform/src/`](./packages/platform/src/) | Spatial LRUD focus engine, `modalityDomBinder.ts`, OEM TV adapters (Tizen/webOS/Vizio) |
| **3** | Shared UI Kit | [`packages/ui-kit/src/`](./packages/ui-kit/src/) | Design tokens, `PatchableElement`, `<sbc-side-nav>`, `<sbc-slider>`, cold-start primitives |
| **4** | Catalog & Details | [`packages/ui-catalog/src/`](./packages/ui-catalog/src/) | Content cards, carousels, `<sbc-content-details>` (`contentDetailsMarkup.ts`) |
| **5** | Video Player | [`packages/ui-player/src/`](./packages/ui-player/src/) | `<sbc-video-player>`, Cinema HUD, subtitle diagnostics, fullscreen & trickplay |
| **6** | Media & Backends | [`packages/media-shaka/src/`](./packages/media-shaka/src/) · [`packages/backend-contract/src/`](./packages/backend-contract/src/) | Shaka/HLS/DASH engines, DRM/EME controllers, Jellyfin & OTT DI adapters |
| **7** | Live Workbench | [`workbench/`](./workbench/) | Interactive showcase deployed to `https://openwebclient-workbench.web.app/` |

---

## Where Do I Edit?

- **Add or harden a shared UI primitive:** Edit `packages/ui-kit/src/`, export via barrel, add tests under `tests/`, and run `npm run build && npm run test:coverage:gate`.
- **Add device or input modality logic:** Keep all OEM/UA/LRUD logic strictly inside `packages/platform/src/` (never inside UI components).

---

## Where to Go Next

- **Status:** You have the 15-package file map and reading spine.
- **Next Logical Steps:** [**🏛️ Layered Architecture →**](./docs/explanation/architecture.md) &nbsp;·&nbsp; [**🤖 AI Operator Playbook →**](./docs/how-to/ai-assisted-development.md) &nbsp;·&nbsp; [**📚 Docs Hub →**](./docs/README.md)
