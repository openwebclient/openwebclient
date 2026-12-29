import net from 'node:net';

/** Type guard checking that a parsed JSON value is a non-null plain object record. */
export const isRecord = (val: unknown): val is Record<string, unknown> => {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
};

const asRecord = (val: unknown): Record<string, unknown> | undefined => {
  return isRecord(val) ? val : undefined;
};

/** Minimal zero-dependency Chrome DevTools Protocol client over Node 22 native WebSocket. */
export interface CdpClient {
  readonly send: (method: string, params?: Record<string, unknown>) => Promise<Record<string, unknown>>;
  readonly on: (method: string, fn: (params: Record<string, unknown>) => void) => void;
  readonly close: () => void;
}

/** Sleeps asynchronously for `ms` milliseconds. */
export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Allocates an ephemeral free localhost TCP port for headless Chromium remote debugging. */
export const getFreePort = (): Promise<number> => {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
};

const extractPageDebuggerUrl = (rawTargets: unknown): string => {
  if (!Array.isArray(rawTargets)) return '';
  for (const item of rawTargets) {
    if (!isRecord(item)) continue;
    if (item['type'] === 'page' && typeof item['webSocketDebuggerUrl'] === 'string') {
      return item['webSocketDebuggerUrl'];
    }
  }
  return '';
};

/** Waits for Chromium's DevTools HTTP target list and connects a typed CDP WebSocket session. */
export const connectCdp = async (port: number): Promise<CdpClient> => {
  let wsUrl = '';
  for (let i = 0; i < 40 && !wsUrl; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      wsUrl = extractPageDebuggerUrl(await res.json());
    } catch {
      wsUrl = '';
    }
    if (!wsUrl) await sleep(250);
  }
  if (!wsUrl) throw new Error('Timed out waiting for headless Chromium CDP endpoint.');

  const ws = new WebSocket(wsUrl);
  const pending = new Map<number, { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void }>();
  const listeners = new Map<string, Array<(p: Record<string, unknown>) => void>>();
  let seq = 0;

  await new Promise<void>((resolve, reject) => {
    ws.addEventListener('open', () => resolve(), { once: true });
    ws.addEventListener('error', () => reject(new Error('CDP WebSocket connection failed')), { once: true });
  });

  ws.addEventListener('message', (event) => {
    const parsed: unknown = JSON.parse(String(event.data));
    if (!isRecord(parsed)) return;
    const msgId = typeof parsed['id'] === 'number' ? parsed['id'] : undefined;
    const entry = msgId !== undefined ? pending.get(msgId) : undefined;

    if (msgId !== undefined && entry) {
      pending.delete(msgId);
      const errRec = asRecord(parsed['error']);

      if (errRec) {
        const msg = typeof errRec['message'] === 'string' ? errRec['message'] : 'CDP error';
        entry.reject(new Error(msg));
      } else {
        entry.resolve(asRecord(parsed['result']) ?? {});
      }
      return;
    }

    const method = typeof parsed['method'] === 'string' ? parsed['method'] : undefined;
    if (method) {
      const params = asRecord(parsed['params']) ?? {};
      for (const fn of listeners.get(method) ?? []) fn(params);
    }
  });

  return {
    send: (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    }),
    on: (method, fn) => { listeners.set(method, [...(listeners.get(method) ?? []), fn]); },
    close: () => { ws.close(); },
  };
};
