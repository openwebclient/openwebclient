import { DEFAULT_BRIDGE_PORT, normalizeOrigin } from '../protocol/index.ts';

/** Parsed CLI configuration for `openclient-bridge`. */
export interface BridgeCliOptions {
  readonly targetOrigin: string;
  readonly port: number;
  readonly host: string;
  readonly allowedOrigins: readonly string[];
  readonly tokenHeader: string | null;
  readonly healthOnly: boolean;
  readonly help: boolean;
}

/** Result of parsing `openclient-bridge` CLI arguments and environment defaults. */
export type ParseBridgeArgsResult =
  | { readonly ok: true; readonly options: BridgeCliOptions }
  | { readonly ok: false; readonly error: string };

const readFlagValue = (argv: readonly string[], idx: number, flag: string): { value: string; nextIdx: number } | null => {
  const eq = flag.indexOf('=');
  if (eq !== -1) {
    return { value: flag.slice(eq + 1), nextIdx: idx };
  }
  const next = argv[idx + 1];
  if (next === undefined || next.startsWith('-')) return null;
  return { value: next, nextIdx: idx + 1 };
};

/** Parses `openclient-bridge` CLI flags with explicit environment fallbacks (`OPENCLIENT_BRIDGE_*`). */
export const parseBridgeArgs = (
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>> = {},
): ParseBridgeArgsResult => {
  let rawTarget = env['OPENCLIENT_BRIDGE_TARGET'] ?? '';
  let rawPort = env['OPENCLIENT_BRIDGE_PORT'] ?? String(DEFAULT_BRIDGE_PORT);
  let host = env['OPENCLIENT_BRIDGE_HOST'] ?? '0.0.0.0';
  const origins: string[] = [];

  const envOrigins = env['OPENCLIENT_BRIDGE_ALLOW_ORIGIN'];
  if (envOrigins) {
    for (const part of envOrigins.split(',')) {
      const clean = part.trim();
      if (clean) origins.push(clean);
    }
  }

  let tokenHeader: string | null = env['OPENCLIENT_BRIDGE_TOKEN_HEADER']?.trim() || null;
  let healthOnly = false;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? '';
    if (arg === '--help' || arg === '-h') {
      help = true;
      continue;
    }
    if (arg === '--health') {
      healthOnly = true;
      continue;
    }

    const name = arg.includes('=') ? arg.slice(0, arg.indexOf('=')) : arg;
    const val = readFlagValue(argv, i, arg);
    if (name === '--target') {
      if (!val) return { ok: false, error: 'Missing value for --target <url>.' };
      rawTarget = val.value;
      i = val.nextIdx;
    } else if (name === '--port') {
      if (!val) return { ok: false, error: 'Missing value for --port <number>.' };
      rawPort = val.value;
      i = val.nextIdx;
    } else if (name === '--host') {
      if (!val) return { ok: false, error: 'Missing value for --host <address>.' };
      host = val.value.trim();
      i = val.nextIdx;
    } else if (name === '--allow-origin') {
      if (!val) return { ok: false, error: 'Missing value for --allow-origin <origin>.' };
      for (const part of val.value.split(',')) {
        const clean = part.trim();
        if (clean) origins.push(clean);
      }
      i = val.nextIdx;
    } else if (name === '--token-header') {
      if (!val) return { ok: false, error: 'Missing value for --token-header <header-name>.' };
      tokenHeader = val.value.trim() || null;
      i = val.nextIdx;
    } else {
      return { ok: false, error: `Unknown flag "${arg}". Run with --help for usage.` };
    }
  }

  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    return { ok: false, error: `Invalid --port "${rawPort}". Expected integer 0..65535.` };
  }

  if (help || healthOnly) {
    return {
      ok: true,
      options: {
        targetOrigin: normalizeOrigin(rawTarget) ?? '',
        port,
        host,
        allowedOrigins: origins.length > 0 ? origins : ['*'],
        tokenHeader,
        healthOnly,
        help,
      },
    };
  }

  const targetOrigin = normalizeOrigin(rawTarget);
  if (!targetOrigin) {
    return {
      ok: false,
      error: 'Missing or invalid --target <url> (or OPENCLIENT_BRIDGE_TARGET). Expected http:// or https:// URL.',
    };
  }

  return {
    ok: true,
    options: {
      targetOrigin,
      port,
      host,
      allowedOrigins: origins.length > 0 ? origins : ['*'],
      tokenHeader,
      healthOnly,
      help,
    },
  };
};
