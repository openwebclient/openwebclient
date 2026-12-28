# @openwebclient/middleware

Zero-dependency HTTPS/WSS LAN Jellyfin gateway, Chrome Private Network Access (PNA) bridge, HLS/DASH manifest rewriter, RFC 6455 WebSocket tunnel, circuit breaker, `openclient-bridge` CLI + Docker image, and `<= 8 KB` gzipped browser/Smart-TV client SDK (`#172`, `#173`, `#175`).

## Why It Exists

Modern HTTPS web clients (`https://openwebclient-workbench.web.app` or any TLS-hosted SPA) cannot directly call an HTTP-only LAN Jellyfin server (`http://<lan-jellyfin-host>:8096`) because:

1. **Mixed Content Blocking:** Browsers block `http://` `fetch`, `video.src`, and `ws://` requests from `https://` pages.
2. **Chrome Private Network Access (PNA):** Requests from public HTTPS origins to private RFC 1918 / `.local` hosts fail preflight unless the server returns `Access-Control-Allow-Private-Network: true`.
3. **CORS & Auth Header Passthrough:** Jellyfin relies on `X-Emby-Authorization`, `X-MediaBrowser-Token`, HTTP `206` byte-range video seeking, `.m3u8`/`.mpd` segment URLs, and `/socket` WebSockets for SyncPlay.

`@openwebclient/middleware` solves all three with zero third-party npm dependencies.

```mermaid
flowchart LR
  Browser["HTTPS SPA / Smart TV"] -->|"HTTPS + WSS + PNA Preflight"| Tunnel["TLS Edge (Cloudflared / Tailscale / Caddy)"]
  Tunnel -->|"HTTP/1.1 + Upgrade"| Bridge["openclient-bridge (:8787)"]
  Bridge -->|"Range 206 + Auth + Rewritten HLS/DASH + WS"| Jellyfin["LAN Jellyfin (<your-lan-jellyfin-url>)"]
```

## Quick Start (CLI)

```bash
npx @openwebclient/middleware \
  --target <your-lan-jellyfin-url> \
  --port 8787 \
  --allow-origin https://openwebclient-workbench.web.app
```

Verify the bridge is healthy:

```bash
npx @openwebclient/middleware --health --port 8787
```

Environment variables: `OPENCLIENT_BRIDGE_TARGET`, `OPENCLIENT_BRIDGE_PORT`, `OPENCLIENT_BRIDGE_HOST`, `OPENCLIENT_BRIDGE_ALLOW_ORIGIN`, `OPENCLIENT_BRIDGE_TOKEN_HEADER`.

## Zero-Trust HTTPS/WSS Tunneling Options

Run `openclient-bridge` on your LAN host (`127.0.0.1:8787`), then terminate TLS with any of:

### Option A — Cloudflare Tunnel (Zero Port Forwarding)

```bash
cloudflared tunnel --url http://localhost:8787
```

### Option B — Tailscale Serve (Private Tailnet HTTPS/WSS)

```bash
tailscale serve --bg 8787
```

### Option C — Caddy TLS Reverse Proxy (Custom Domain)

```caddyfile
bridge.example.com {
  reverse_proxy 127.0.0.1:8787
}
```

## Docker Usage

Build and run the non-root Node 22 Alpine container:

```bash
docker build -f packages/middleware/docker/Dockerfile.bridge -t openclient-bridge packages/middleware
docker run -d --name openclient-bridge \
  -p 8787:8787 \
  -e OPENCLIENT_BRIDGE_TARGET=<your-lan-jellyfin-url> \
  -e OPENCLIENT_BRIDGE_ALLOW_ORIGIN=https://openwebclient-workbench.web.app \
  openclient-bridge
```

## Thin Browser/TV Client SDK (`<= 8 KB` Gzipped)

```ts
import { createMiddlewareClient, createServerSwitcher } from '@openwebclient/middleware/client';

const client = createMiddlewareClient({
  pageOrigin: window.location.origin,
  targetUrl: '<your-lan-jellyfin-url>',
  gatewayUrl: 'https://bridge.example.com',
  authHeaders: { 'X-Emby-Authorization': 'MediaBrowser Client="OpenClient"' },
});

const streamUrl = client.buildStreamUrl('/Videos/item-1/master.m3u8');
const socketUrl = client.buildSocketUrl('/socket', { deviceId: 'living-room-tv' });
```

## Public Exports

- `@openwebclient/middleware/client`: `resolveTransportMode`, `probeGatewayHealth`, `createMiddlewareClient`, `createServerSwitcher`, `MIDDLEWARE_SERVER_SWITCH_EVENT`
- `@openwebclient/middleware/gateway`: `createGatewayServer`, `startGatewayServer`, `createCircuitBreaker`, `rewriteHlsManifest`, `rewriteDashMpd`, `buildCorsAndPnaHeaders`, `resolveAllowedTargetUrl`, `attachWebSocketProxy`
- `@openwebclient/middleware/protocol`: `normalizeOrigin`, `isPrivateOrLoopbackHost`, `buildGatewayProxyPath`, `parseGatewayProxyPath`, `toWebSocketOrigin`, protocol constants & types
- `@openwebclient/middleware/cli`: `parseBridgeArgs`, `runBridgeCli`
