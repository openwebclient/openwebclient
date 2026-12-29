# @openwebclient/transport

Wave-0 isomorphic HTTP and WebSocket transport layer shared across backend adapters without cross-layer coupling.

- **Dependencies:** `@openwebclient/data-types`, `@openwebclient/primitives` (`Wave 0`)
- **Subpaths:** `.`, `./http`, `./socket`, `./package.json`

## Exported Transport Primitives

- `./http`: `createJsonHttpClient`, `HttpApiError`, `extractErrorStatus`, `fetchTextWithTimeout`, `isTerminalAuthFailure`, `CreateJsonHttpClientOptions`, `FetchLike`, `HttpResponseLike`
- `./socket`: `createJellyfinSocketClient`, `buildJellyfinSocketUrl`, `computeReconnectDelayMs`, `CreateJellyfinSocketClientOptions`, `JellyfinSocketClient`, `JellyfinSocketMessage`, `SocketSubscriptionFrame`, `WebSocketLike`
