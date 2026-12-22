<div align="center">

# Agent Setup — `openwebclient` (`public-oss`)

**One-shot AI setup for zero-framework strict-TS Web Components, 16 Smart TV hardening invariants, and `<= 600`-token `build-once-gov` MCP enforcement.**

[![Zero Frameworks](https://img.shields.io/badge/Frameworks-Zero%20React%2FVue-22c55e.svg)](#2-non-negotiable-repository-invariants)
[![MCP Floor](https://img.shields.io/badge/MCP%20Budget-%3C%3D600%20Tokens-0ea5e9.svg)](#1-one-block-stdio-mcp-wiring)

**Jump to:** &nbsp; [**← Docs Hub**](./README.md) &nbsp;·&nbsp; [**🤖 AI Operator Playbook →**](./how-to/ai-assisted-development.md) &nbsp;·&nbsp; [**🧪 Workbench Lab →**](./tutorials/01-workbench-component-and-lrud-lab.md)

</div>

## 1. One-Block Stdio MCP Wiring
```json
{
  "mcpServers": {
    "build-once-gov": {
      "command": "npx",
      "args": ["--yes", "@build-once-spa/governance", "mcp", "--task-class", "ui-surface"]
    }
  }
}
```

## 2. Non-Negotiable Repository Invariants
- **Zero React/Vue:** Plain ES/TS Custom Elements (`sbc-*`) only (`lint --no-frameworks`).
- **SSR & Shadow DOM Safety:** Guard `window`/`document`, never write `navigator.userAgent` outside `packages/platform`, read state exclusively via selectors, and keep `<= 150` LOC soft per module.
- **Before/After Visual Evidence (`RFC-005`):** Any UI change requires unlisted Before/After Gist screenshots for every affected surface plus `npm run test:coverage:gate`.
- **Zone 1 Gate:** Never push to `main`, merge PRs, or publish npm packages without explicit human approval.

End of setup file.
