# `@openwebclient/backend-mock`

Zero-network `InMemory` `MediaBackendContract` adapter, deterministic seed catalog, SVG artwork, and open-source comics/manga fixtures for local development, Workbench previews, and unit tests.

```ts
import { createInMemoryBackendAdapter } from '@openwebclient/backend-mock';

const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
```
