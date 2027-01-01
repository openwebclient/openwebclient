<div align="center">

# `@openwebclient/backend-conformance`

**Dual-mode (`mock` / `live`) L0/L1 `MediaBackendContract` conformance runner, deterministic mock adapter, subtitle delivery validator, and capability report formatter.**

![npm](https://img.shields.io/npm/v/@openwebclient/backend-conformance?color=0969da&label=npm)
![sideEffects](https://img.shields.io/badge/sideEffects-false-0969da)
![node](https://img.shields.io/badge/node-%3E%3D22.18.0-2da44e)
![license](https://img.shields.io/badge/license-MIT-6e7781)

**Jump to:** [Quick Start →](#quick-start) · [Adapter Integrations →](#adapter-integrations) · [Conformance Matrix →](#conformance-check-matrix) · [Report Output →](#passfail-capability-report-output) · [Publish Readiness →](#publish--ci-readiness) · [API →](#api-surface)

</div>

---

## Why This Package Exists

- **Problem:** Multi-backend media clients and open-source media server adapters (Jellyfin, PeerTube, Owncast, custom OTT) break silently on auth sessions, catalog envelopes, playback descriptors, subtitle delivery rules, and error normalization because there is no standardized contract test kit.
- **Standardized Contract Verification:** `@openwebclient/backend-conformance` pairs with `@openwebclient/backend-contract` to run an executable L0/L1 conformance suite in CI against either zero-network mocks or gated live endpoints.

> [!NOTE]
> All modules ship as tree-shakeable ESM with `exactOptionalPropertyTypes: true`, `sideEffects: false`, `0` React/Vue dependencies, and `0` `any` types.

---

## Quick Start

```bash
npm install @openwebclient/backend-conformance
```

Wire `@openwebclient/backend-conformance` against a mock or live provider adapter in under 15 lines:

```ts
import {
  createMockConformanceAdapter,
  formatConformanceReport,
  runBackendContractConformance,
} from '@openwebclient/backend-conformance';

const adapter = createMockConformanceAdapter({ flavor: 'jellyfin', enableL1Vod: true });
const report = await runBackendContractConformance(() => adapter, {
  mode: process.env['LIVE_PROVIDERS'] === '1' ? 'live' : 'mock',
  throwOnFailure: true,
});
console.log(formatConformanceReport(report, { capabilities: adapter.capabilities }));
```

---

## Adapter Integrations

<details>
<summary><strong>1. Zero-Network Mock Mode (CI Default)</strong></summary>

```ts
import { createMockConformanceAdapter, runBackendContractConformance } from '@openwebclient/backend-conformance';

const report = await runBackendContractConformance(
  () => createMockConformanceAdapter({ flavor: 'streaming-ott', enableL1Vod: true }),
  { mode: 'mock', throwOnFailure: true },
);
```

- Supports `'jellyfin'` and `'streaming-ott'` flavors via `@openwebclient/backend-mock`.
- Setting `enableL1Vod: true` attaches a deterministic `L1ExtensionRegistry.vodLibrary` (series, seasons, episodes, trickplay, media segments, play state).

</details>

<details>
<summary><strong>2. Live Endpoint Mode (Gated by <code>LIVE_PROVIDERS=1</code>)</strong></summary>

```ts
import { runBackendContractConformance } from '@openwebclient/backend-conformance';

const report = await runBackendContractConformance(
  () => createMyLiveAdapter({ baseUrl: process.env['MEDIA_SERVER_URL'] ?? '' }),
  {
    mode: 'live',
    liveGateBehavior: 'skip', // or 'throw' to fail fast when LIVE_PROVIDERS=1 is unset
  },
);
```

- When `mode: 'live'` and `LIVE_PROVIDERS !== '1'`, `runBackendContractConformance` safely skips without invoking the factory (`skipped: true`, `ok: true`) unless `liveGateBehavior: 'throw'` is set.

</details>

<details>
<summary><strong>3. Minimal Custom Adapter Harness</strong></summary>

See [examples/minimal-adapter.ts](./examples/minimal-adapter.ts) for a complete, standalone custom adapter harness implementing the 10 required `MediaBackendContract` domains (`auth`, `profiles`, `catalog`, `userData`, `playback`, `liveTv`, `syncPlay`, `sessions`, `downloads`, `admin`) and running L0 conformance + subtitle delivery validation.

Run it locally after building:

```bash
npm run build -w @openwebclient/backend-conformance
node packages/backend-conformance/examples/minimal-adapter.ts
```

</details>

<details>
<summary><strong>4. Subtitle Delivery Descriptor Validation</strong></summary>

```ts
import { verifySubtitleTrackDeliveryDescriptors } from '@openwebclient/backend-conformance';

const summary = verifySubtitleTrackDeliveryDescriptors([
  {
    id: 'sub-en',
    language: 'en',
    label: 'English',
    codec: 'subrip',
    format: 'vtt',
    fallbackUrls: ['https://cdn.example.invalid/subtitles/en.vtt'],
    requiresServerBurnIn: false,
  },
]);
```

- Enforces `requiresServerBurnIn: true` for bitmap codecs (`pgssub`, `dvdsub`, `dvbsub`, `hdmv_pgs_subtitle`, `dvd_subtitle`, `xsub`).
- Enforces `requiresServerBurnIn: false` and non-empty ordered `fallbackUrls` for text codecs.

</details>

---

## Conformance Check Matrix

| Check Name | Layer | What It Verifies |
| --- | --- | --- |
| `contract-domains` | L0 | `assertMediaBackendContract(adapter)` validates all 10 required domains and `id` |
| `capability-flags` | L0 | Every entry in `adapter.capabilities` is a strict `boolean` |
| `auth-session` | L0 | `auth.getSession()` exists and resolves to a session object |
| `catalog-l0-envelope` | L0 | `catalog.getHomeFeed()` returns `{ rails: [] }` and wraps cleanly in `L0ResourceEnvelope` |
| `playback-l0-descriptor` | L0 | `playback.resolvePlaybackInfo(itemId)` returns valid `streamUrl` and `PlaybackSourceDescriptor` L0 envelope |
| `error-normalization` | L0 | `HttpApiError` normalizes via `normalizeContractError` with `providerId`, `status`, and `retryable` |
| `verifySubtitleTrackDeliveryDescriptors` | L0/L1 | Bitmap burn-in invariants and non-empty `fallbackUrls` for text subtitle tracks |

---

## Pass/Fail Capability Report Output

Running `formatConformanceReport(report, { capabilities: adapter.capabilities })` produces deterministic CI output:

```text
[PASS] @openwebclient/backend-conformance | provider=custom-ott-example | mode=mock | 6/6 passed
  [PASS] contract-domains — Verified 10 required domains on "custom-ott-example"
  [PASS] capability-flags — Validated 20 boolean capability flags
  [PASS] auth-session — auth.getSession returned session object
  [PASS] catalog-l0-envelope — Wrapped 1 rails in L0 envelope
  [PASS] playback-l0-descriptor — Normalized playback descriptor (hls)
  [PASS] error-normalization — Normalized RATE_LIMITED (429)
  Capabilities (20): emailPasswordAuth=on, devicePinAuth=off, ...
```

---

## Publish & CI Readiness

- **Tree-Shakeable ESM:** `"type": "module"`, `"sideEffects": false`, and `@openclient/source` workspace condition.
- **Clean Tarball Surface:** `"files"` includes only `dist` and `README.md`, excluding `__tests__`, `__fixtures__`, `*.test.*`, `*.spec.*`, `*.tsbuildinfo`, and `*.map`.
- **Provenance Ready:** `"repository.directory": "packages/backend-conformance"`, `"publishConfig": { "access": "public" }`, and `"engines": { "node": ">=22.18.0" }`.

---

## API Surface

- `runBackendContractConformance(createAdapter, options)` — executes the 6-step L0 conformance suite in `'mock'` or `'live'` mode.
- `formatConformanceReport(report, options)` — formats a `ConformanceRunReport` and optional capability map into a pass/fail summary.
- `createMockConformanceAdapter(options)` — creates a deterministic zero-network adapter with optional `enableL1Vod` extensions.
- `verifySubtitleTrackDeliveryDescriptors(tracks)` — validates text vs. bitmap subtitle delivery invariants.
- Types: `ConformanceAdapterFactory`, `ConformanceCheckResult`, `ConformanceMode`, `ConformanceOptions`, `ConformanceRunReport`, `FormatConformanceReportOptions`, `CreateMockConformanceOptions`, `MockConformanceAdapter`.

---

## Where to Go Next

- **Example Harness:** [examples/minimal-adapter.ts](./examples/minimal-adapter.ts) — minimal custom adapter conformance runner.
- **Repository:** [OpenClient on GitHub](https://github.com/openwebclient/openwebclient) · [Report an Issue](https://github.com/openwebclient/openwebclient/issues)
