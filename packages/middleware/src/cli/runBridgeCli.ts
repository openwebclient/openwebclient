import { startGatewayServer, type GatewayHandle } from '../gateway/index.ts';
import { GATEWAY_HEALTH_PATH } from '../protocol/index.ts';
import { parseBridgeArgs } from './parseArgs.ts';

/** Injectable I/O and lifecycle dependencies for testing `runBridgeCli`. */
export interface RunBridgeCliDeps {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly stdout?: (line: string) => void;
  readonly stderr?: (line: string) => void;
  readonly fetchImpl?: (input: string) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;
  readonly registerSignals?: boolean;
  readonly waitForSignal?: boolean;
}

const USAGE = [
  'openclient-bridge — Zero-dependency LAN Jellyfin HTTPS/WSS & Chrome PNA gateway',
  '',
  'Usage:',
  '  openclient-bridge --target <url> [--port 8787] [--host 0.0.0.0] [--allow-origin <origin>] [--token-header <name>]',
  '  openclient-bridge --health [--port 8787]',
  '',
  'Environment fallbacks:',
  '  OPENCLIENT_BRIDGE_TARGET, OPENCLIENT_BRIDGE_PORT, OPENCLIENT_BRIDGE_HOST,',
  '  OPENCLIENT_BRIDGE_ALLOW_ORIGIN, OPENCLIENT_BRIDGE_TOKEN_HEADER',
].join('\n');

/** Executes the `openclient-bridge` CLI and returns an explicit POSIX exit code. */
export const runBridgeCli = async (
  argv: readonly string[],
  deps: RunBridgeCliDeps = {},
): Promise<number> => {
  const stdout = deps.stdout ?? ((line: string) => console.log(line));
  const stderr = deps.stderr ?? ((line: string) => console.error(line));
  const parsed = parseBridgeArgs(argv, deps.env ?? process.env);

  if (!parsed.ok) {
    stderr(`Error: ${parsed.error}`);
    return 2;
  }

  const { options } = parsed;
  if (options.help) {
    stdout(USAGE);
    return 0;
  }

  if (options.healthOnly) {
    const fetchFn = deps.fetchImpl ?? ((url: string) => fetch(url));
    try {
      const res = await fetchFn(`http://127.0.0.1:${options.port}${GATEWAY_HEALTH_PATH}`);
      const text = await res.text();
      if (!res.ok) {
        stderr(`Unhealthy (${res.status}): ${text}`);
        return 1;
      }
      stdout(text);
      return 0;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      stderr(`Health check failed: ${msg}`);
      return 1;
    }
  }

  let handle: GatewayHandle;
  try {
    handle = await startGatewayServer({
      targetOrigin: options.targetOrigin,
      port: options.port,
      host: options.host,
      allowedOrigins: options.allowedOrigins,
      tokenHeaderName: options.tokenHeader,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    stderr(`Failed to start openclient-bridge: ${msg}`);
    return 1;
  }

  stdout(
    `openclient-bridge listening on ${handle.baseUrl} -> ${options.targetOrigin} (origins: ${options.allowedOrigins.join(', ')})`,
  );

  if (deps.waitForSignal === false) {
    await handle.close();
    return 0;
  }

  await new Promise<void>((resolve) => {
    const shutdown = (): void => {
      void handle.close().finally(resolve);
    };
    if (deps.registerSignals !== false) {
      process.once('SIGINT', shutdown);
      process.once('SIGTERM', shutdown);
    }
  });

  return 0;
};
