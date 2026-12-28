export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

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
