<div align="center">

# Directory Structure

**`openwebclient/` (`shared-browser-client-components`) — Annotated module map of `packages/`, `workbench/`, `scripts/` & `tests/`**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](../../README.md)
[![Architecture](https://img.shields.io/badge/Docs-Architecture-6366f1.svg)](../explanation/architecture.md)
[![RFC-001 Compliant](https://img.shields.io/badge/RFC--001-%3C%3D150%20LOC%20%7C%20Barrels-22c55e.svg)](../../CONTRIBUTING.md)

[<kbd>&nbsp;README&nbsp;</kbd>](../../README.md) [<kbd>&nbsp;Architecture&nbsp;</kbd>](../explanation/architecture.md) [<kbd>&nbsp;Testing & CI&nbsp;</kbd>](../how-to/testing-and-ci.md) [<kbd>&nbsp;Localization&nbsp;</kbd>](../how-to/localization.md)

</div>

> [!NOTE]
> Every source directory follows RFC-001 `v2.49` modularity rules: non-test files stay `<= 150 LOC` soft (`<= 250 LOC` hard), each subdirectory exports a barrel `index.ts`, cross-directory internal imports use Node `package.json` `"imports"` (`#...`), and behavioral modules are mirrored 1:1 in `__tests__/<module>.test.ts`.

```text
openwebclient/                              # Repository root (publishes shared-browser-client-components + 14 @openwebclient/*)
├── .github/
│   ├── ISSUE_TEMPLATE/                     # Bug report & feature request templates
│   ├── PULL_REQUEST_TEMPLATE.md            # Enforced by @build-once-spa/deploy-cli quality:check
│   └── workflows/                          # PR merge gate, npm publish, RFC compliance & preview release
├── docs/                                   # Diataxis hub (tutorials/, how-to/, reference/, explanation/)
├── scripts/
│   ├── build-workbench.mjs                 # Builds Workbench SPA via @build-once-spa/vite + version.json
│   ├── benchmark-tv-budgets.ts             # Enforces gzipped Smart TV budgets across packages/*/dist/
│   └── package-impact.ts                   # Traces package ownership & downstream blast radius
├── packages/                               # 14 granular @openwebclient/* workspaces (acyclic DAG)
│   ├── core/src/                           # EventBus, Store, Router, I18n, Consent, Bandits, SDUI, OpsSignals, SW/SSR
│   ├── platform/src/                       # DeviceContext (14 targets), SpatialDom, Input, OEM hooks, Billing
│   ├── backend-contract/src/               # MediaBackendContract, HttpClient (401 single-flight + retry), ServerRegistry
│   ├── backend-jellyfin/src/               # Jellyfin REST + persistent /socket WebSocket adapter
│   ├── backend-ott/src/                    # Streaming OTT / SVOD REST adapter
│   ├── media-core/src/                     # PlaybackEngine, Trickplay, BIF, QoE Beacons, Keep-Alive, Subtitles
│   ├── media-shaka/src/                    # Shaka DASH/HLS adapter, EME DRM, FairPlay/HDCP, Tizen AVPlay
│   ├── media-ads/src/                      # VAST/VMAP, SSAI timeline, Google IMA, OMID, TrueX, PAL nonce
│   ├── media-books/src/                    # Zero-dependency ZIP/CBZ/EPUB/PDF archive decoders
│   ├── math/src/                           # Wave-0 scalar, geometry, scroll & stats math primitives
│   ├── ui-tokens/src/                      # Wave-0 design, motion, surface tokens & theme presets
│   ├── ui-kit/src/                         # BaseElement, Display Matrix, Tokens, primitives/atoms
│   ├── ui-player/src/                      # Player elements (sbc-video-player, cast, subtitle-previewer, BIF, QoS, Skip)
│   ├── ui-catalog/src/                     # Discovery, photos, community, downloads, account, paywall & 10k recycler
│   ├── ui-live/src/                        # Live TV EPG/IPTV tuner, countdown & SyncPlay elements
│   ├── ui-books/src/                       # CBZ/EPUB/PDF book & RTL manga reader
│   ├── ui-music/src/                       # Music hub & audio mini-player
│   ├── ui-admin/src/                       # Admin dashboard, 8-tab console & setup wizard
├── tests/                                  # Cross-domain integration & live Workbench Chromium smoke tests
├── workbench/                              # Standalone TypeScript demo/QA Workbench SPA
├── tsconfig.json                           # Strict library compilation -> dist-lib/
├── tsconfig.workbench.json                 # Strict Workbench compilation -> dist-workbench/
└── package.json                            # Root umbrella (shared-browser-client-components) & workspace scripts
```

---

## Where to Go Next

- **Status:** You have the complete `openwebclient/` directory and 14-package workspace map.
- **Next Logical Steps:** [**🏛️ Architecture Guide →**](../explanation/architecture.md) &nbsp;·&nbsp; [**← Reference Index**](./README.md) &nbsp;·&nbsp; [**📚 Docs Hub →**](../README.md)
