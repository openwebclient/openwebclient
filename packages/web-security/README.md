# `@openwebclient/web-security`

Zero-dependency, `sideEffects: false`, cycle-safe PII/token redactor and deterministic WebCrypto/Node canonical JSON HMAC-SHA256 signer.

## Why `@openwebclient/web-security`?

Browser telemetry pipelines, Edge workers, and AI-agentic tools cannot safely use Node-specific redactors like `fast-redact` or naive `JSON.stringify` before logging or signing payloads:

- **Circular references** in DOM/runtime/agent state throw `TypeError` in `JSON.stringify`.
- **Inline credentials** (`Bearer ...`, JWTs, `Cookie:` headers, `ghp_`/`AKIA`/`npm_` tokens) leak in unstructured error messages and debug snapshots.
- **Signature drift** occurs when object key order differs between browser WebCrypto and Node services.

`@openwebclient/web-security` solves all three in **zero runtime dependencies** across Browser WebCrypto, Cloudflare/Edge Workers, and Node `>= 18`.

## Install

```bash
npm install @openwebclient/web-security
```

## Subpath Exports

| Subpath | Exports | Purpose |
| :--- | :--- | :--- |
| `@openwebclient/web-security` | All redaction & crypto helpers + `RedactSensitiveOptions` | Full package barrel |
| `@openwebclient/web-security/redact` | `redactSensitiveValue`, `redactSensitiveConfigFields`, `scrubInlineSecrets`, `findEmbeddedSecretPath`, `isSensitiveKey`, `isSecretKeyName`, `isSecretStringValue` | Cycle-safe recursive PII/token redaction |
| `@openwebclient/web-security/crypto` | `canonicalJsonStringify`, `computeHmacSha256Hex`, `signCanonicalJsonHex`, `verifyHmacSha256Hex`, `constantTimeHexEqual` | Deterministic JSON + WebCrypto HMAC-SHA256 |

## Usage

### 1. Browser / Edge Telemetry & AI-Agent Log Redaction

```ts
import { redactSensitiveValue, scrubInlineSecrets } from '@openwebclient/web-security/redact';

const agentState: Record<string, unknown> = {
  tool: 'fetchProfile',
  authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig1234567890',
};
agentState.self = agentState;

// Safe to serialize: { tool: 'fetchProfile', authorization: '[REDACTED]', self: '[Circular]' }
const safeSnapshot = redactSensitiveValue(agentState);

// Scrub unstructured log/error lines
const safeLine = scrubInlineSecrets('GET /api Cookie: sid=secret123 Bearer tok_1234567890ab');
```

### 2. Deterministic Canonical JSON Signing (WebCrypto <-> Node Parity)

```ts
import { signCanonicalJsonHex, verifyHmacSha256Hex, canonicalJsonStringify } from '@openwebclient/web-security/crypto';

const payload = { timestamp: 1735520000, action: 'telemetry.flush', meta: { b: 2, a: 1 } };
const signature = await signCanonicalJsonHex(payload, process.env.SIGNING_KEY ?? 'dev-key');

// Identical digest on Edge/Node regardless of key insertion order
const valid = await verifyHmacSha256Hex(canonicalJsonStringify(payload), 'dev-key', signature);
```

## License

MIT
