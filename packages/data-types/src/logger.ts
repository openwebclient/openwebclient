import { createEnumGuard, freezeEnumValues } from './enumGuard.ts';

/** Canonical structured log severity levels. */
export const LOG_LEVEL = /*#__PURE__*/ Object.freeze({
  DEBUG: 'debug',
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
} as const);

/** Union of canonical structured log severity levels. */
export type LogLevel = (typeof LOG_LEVEL)[keyof typeof LOG_LEVEL];

/** Ordered canonical structured log severity levels. */
export const LOG_LEVELS: readonly LogLevel[] = freezeEnumValues(LOG_LEVEL);

/** Runtime type guard verifying whether a value is a canonical `LogLevel`. */
export const isLogLevel = createEnumGuard(LOG_LEVELS);

/** Immutable structured log record emitted to injected sinks and retained in ring history. */
export interface LogEntry {
  readonly level: LogLevel;
  readonly scope: string;
  readonly message: string;
  readonly timestamp: string;
  readonly context?: Readonly<Record<string, unknown>>;
}

export type LogSink = (entry: LogEntry) => void;

/** Scoped structured logger with child-scope derivation and isolated sink fan-out. */
export interface StructuredLogger {
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
  child(subScope: string): StructuredLogger;
  getHistory(): ReadonlyArray<LogEntry>;
}
