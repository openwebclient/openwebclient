import { LOG_LEVEL } from '@openwebclient/data-types';
import type { LogEntry, LogLevel, LogSink, StructuredLogger } from '@openwebclient/data-types/runtime';

export type { LogEntry, LogLevel, LogSink, StructuredLogger };

const LEVEL_RANK: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/**
 * Structured, sink-injectable logger replacing raw `console.*` calls
 * across client domains (RFC-001 §8.2 / §8.4). Failing sinks are isolated
 * so logging never interrupts playback or UI rendering.
 */
export const createLogger = (options: {
  scope?: string;
  minLevel?: LogLevel;
  sinks?: ReadonlyArray<LogSink>;
  maxHistory?: number;
} = {}): StructuredLogger => {
  const scope = options.scope || 'openclient';
  const minRank = LEVEL_RANK[options.minLevel ?? 'info'];
  const sinks = options.sinks ?? [];
  const maxHistory = Math.max(10, options.maxHistory ?? 100);
  const history: LogEntry[] = [];

  const emit = (level: LogLevel, message: string, context?: Record<string, unknown>): void => {
    if (LEVEL_RANK[level] < minRank) return;

    const entry: LogEntry = Object.freeze({
      level,
      scope,
      message,
      timestamp: new Date().toISOString(),
      ...(context ? { context: Object.freeze({ ...context }) } : {}),
    });

    history.push(entry);
    if (history.length > maxHistory) history.shift();
    for (const sink of sinks) {
      try {
        sink(entry);
      } catch {
        /* rfc-allow RFC-001-NO-EMPTY-CATCH: Isolate failing log sinks from runtime flow per RFC-001 §8.2 */
        continue;
      }
    }
  };

  return Object.freeze<StructuredLogger>({
    debug: (m: string, c?: Record<string, unknown>) => emit(LOG_LEVEL.DEBUG, m, c),
    info: (m: string, c?: Record<string, unknown>) => emit(LOG_LEVEL.INFO, m, c),
    warn: (m: string, c?: Record<string, unknown>) => emit(LOG_LEVEL.WARN, m, c),
    error: (m: string, c?: Record<string, unknown>) => emit(LOG_LEVEL.ERROR, m, c),
    child: (subScope: string) =>
      createLogger({
        scope: `${scope}:${subScope}`,
        ...(options.minLevel !== undefined ? { minLevel: options.minLevel } : {}),
        sinks,
        maxHistory,
      }),
    getHistory: () => history.slice(),
  });
};
