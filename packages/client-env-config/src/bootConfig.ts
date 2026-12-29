import type {
  OpenClientRuntimeConfig,
  ResolvedRuntimeBootConfig,
  ResolveRuntimeBootConfigInput,
} from '@openwebclient/data-types/env';
import { assertNoEmbeddedSecrets } from './envAllowlist.ts';
import { DEFAULT_ROOT_CONFIG } from './defaults.ts';

export type {
  OpenClientRuntimeConfig,
  ResolvedRuntimeBootConfig,
  ResolveRuntimeBootConfigInput,
};

const normalizeServerUrl = (raw: string | null | undefined, origin: string): string | null => {
  const value = String(raw || '').trim();
  if (!value) return null;
  if (value === 'same-origin') return origin || null;
  if (value.startsWith('/') && origin) return `${origin.replace(/\/+$/, '')}${value}`;
  return value;
};

/** Resolves SPA boot mode & server URL: query (`?backend`/`?server`) > `injectedConfig` > SSR > default flavor. */
export const resolveRuntimeBootConfig = (
  input: ResolveRuntimeBootConfigInput = {},
): ResolvedRuntimeBootConfig => {
  const params = new URLSearchParams(input.search ?? '');
  const origin = input.origin ?? '';
  const injected = input.injectedConfig ?? null;
  const gp = (k: string) => params.get(k)?.trim() || null;

  const queryMode = gp('backend');
  const queryServer = gp('server');
  const injectedMode = injected?.backendMode?.trim() || null;
  const injectedServer = injected?.serverUrl?.trim() || null;
  const fallbackMode = input.defaultMode ?? DEFAULT_ROOT_CONFIG['prod']?.defaults.defaultBackendFlavor ?? 'jellyfin';

  const mode =
    queryMode ||
    (queryServer ? 'jellyfin-live' : null) ||
    injectedMode ||
    (injectedServer ? 'jellyfin-live' : null) ||
    input.ssrBackendMode ||
    fallbackMode;
  const serverUrl = normalizeServerUrl(queryServer ?? injectedServer, origin);
  const uiMode: 'web' | 'tv' = (gp('ui') || injected?.uiMode || 'web').toLowerCase() === 'tv' ? 'tv' : 'web';

  return Object.freeze({ mode, serverUrl, uiMode });
};

/** Renders an XSS-safe, secret-checked `openclient-config.js` runtime injection script. */
export const renderRuntimeConfigScript = (config: OpenClientRuntimeConfig = {}): string => {
  assertNoEmbeddedSecrets(config, 'openclient-config');
  const payload = JSON.stringify(config)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
  return `window.__OPENCLIENT_CONFIG__ = Object.assign({}, window.__OPENCLIENT_CONFIG__ || {}, ${payload});\n`;
};
