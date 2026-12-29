# `@openwebclient/backend-conformance`

Dual-mode (`mock` / `live`) `MediaBackendContract` conformance runner and deterministic L0/L1 mock conformance adapter.

```ts
import { createMockConformanceAdapter, runBackendContractConformance } from '@openwebclient/backend-conformance';

const report = await runBackendContractConformance(() => createMockConformanceAdapter({ flavor: 'jellyfin' }));
```
