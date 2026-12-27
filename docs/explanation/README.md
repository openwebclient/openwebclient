<div align="center">

# Explanation — OpenWebClient

**Understanding-oriented deep dives into layered Web Component architecture, reactive state, backend DI, and media/ad/QoE pipelines.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](../../LICENSE)
[![Diataxis: Explanation](https://img.shields.io/badge/Diataxis-Explanation-f59e0b.svg)](../README.md)

**Jump to:** &nbsp; [**← Docs Hub**](../README.md) &nbsp;·&nbsp; [**🏛️ Architecture Guide →**](./architecture.md) &nbsp;·&nbsp; [**🧭 Codebase Tour →**](../../CODEBASE_TOUR.md) &nbsp;·&nbsp; [**📘 Reference →**](../reference/README.md)

</div>

---

## Understanding-Oriented Guides

Explanation documents clarify *why* the library separates platform profiles, backend contracts, media pipelines, and Shadow DOM Custom Elements the way it does.

| Guide | Core Concepts Covered |
| :--- | :--- |
| [**Layered Architecture & Pipelines**](./architecture.md) | Zero-framework invariants, EventBus + signal store, single-flight `401` HTTP resilience, Shaka MSE/EME, VAST/SSAI/PAL ads, QoE beacons, and BIF scrubbing |
| [**Codebase Tour (`CODEBASE_TOUR.md`)**](../../CODEBASE_TOUR.md) | Guided 10-minute walkthrough across the 8 load-bearing modules and 14 `@openwebclient/*` packages |

---

## Where to Go Next

- **Status:** You have the complete Explanation index for `openwebclient/`.
- **Next Logical Steps:** [**🏛️ Read Architecture Guide →**](./architecture.md) &nbsp;·&nbsp; [**🧪 Hands-On Workbench Lab →**](../tutorials/01-workbench-component-and-lrud-lab.md) &nbsp;·&nbsp; [**← Docs Hub**](../README.md)
