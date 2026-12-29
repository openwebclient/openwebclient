export type Unsubscribe = () => void;

/** Bounded diagnostic entry recorded whenever an event is emitted on `EventBus`. */
export interface EventBusHistoryEntry {
  type: string;
  detail: unknown;
  timestamp: number;
}

export type EventBusHandler<T = unknown> = (detail: T, event: CustomEvent<T>) => void;

/** Namespaced pub/sub event bus supporting wildcard listeners and bounded history. */
export interface EventBus {
  emit(type: string): Record<string, unknown>;
  emit<T>(type: string, detail: T): T;
  on<T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe;
  once<T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe;
  getHistory(): EventBusHistoryEntry[];
  clearHistory(): void;
}

export type SignalListener<T> = (next: T, prev: T | undefined) => void;

/** Writable reactive primitive notifying subscribers on value transitions. */
export interface Signal<T> {
  get(): T;
  set(nextValue: T | ((prev: T) => T)): T;
  subscribe(listener: SignalListener<T>, options?: { immediate?: boolean }): Unsubscribe;
}

/** Read-only derived signal recomputed lazily from upstream reactive sources. */
export interface ComputedSignal<T> {
  get(): T;
  subscribe(listener: SignalListener<T>, options?: { immediate?: boolean }): Unsubscribe;
  dispose(): void;
}

/** Structured action object dispatched to `ReactiveStore` reducers. */
export interface StoreAction<TPayload = unknown> {
  type: string;
  payload?: TPayload;
}

export type StoreReducer<TState extends Record<string, unknown> = Record<string, unknown>> = (
  prev: TState,
  payload: unknown,
  action?: StoreAction,
) => TState;

/** Signal-backed application state container with selector subscriptions and action dispatch. */
export interface ReactiveStore<TState extends Record<string, unknown> = Record<string, unknown>> {
  getState(): TState;
  dispatch(actionOrType: string | StoreAction, payload?: unknown): TState;
  select<TSelected>(
    selectorFn: (state: TState) => TSelected,
    listener: SignalListener<TSelected>,
    options?: { immediate?: boolean },
  ): Unsubscribe;
  subscribe: Signal<TState>['subscribe'];
}

/** Core host dependencies supplied to a plugin's `install` lifecycle hook. */
export interface PluginInstallContext {
  eventBus: EventBus | null;
  store: ReactiveStore | null;
}

/** Self-registering plugin contract defining unique name, `install`, and optional `destroy`. */
export interface PluginDescriptor {
  name: string;
  install(context?: PluginInstallContext): Unsubscribe | void;
  destroy?(): void;
}

/** Registry managing plugin installation, replacement, and reverse-order teardown. */
export interface PluginRegistry {
  register(pluginDescriptor: PluginDescriptor): Unsubscribe;
  unregister(name: string): boolean;
  destroy(name: string): boolean;
  destroyAll(): void;
  list(): string[];
  has(name: string): boolean;
}

/** Layered runtime feature-flag reader and override store. */
export interface FeatureFlags {
  isEnabled(flagName: string, fallback?: boolean): boolean;
  getValue<T = unknown>(flagName: string, fallback?: T): T | unknown;
  setOverride(flagName: string, value: unknown): void;
  getAll(): Record<string, unknown>;
}

/** Immutable analytics payload enriched with session, device target, and merged context. */
export interface TelemetryEnvelope {
  readonly eventName: string;
  readonly timestamp: number;
  readonly sessionId: string;
  readonly targetId: string;
  readonly clientClass: string;
  readonly context: Readonly<Record<string, unknown>>;
  readonly properties: Readonly<Record<string, unknown>>;
}

/** Buffered client telemetry dispatcher forwarding envelopes to injected sinks and EventBus. */
export interface TelemetryPipeline {
  readonly sessionId: string;
  track(eventName: string, properties?: Record<string, unknown>): TelemetryEnvelope;
  setContext(patch?: Record<string, unknown>): Record<string, unknown>;
  getContext(): Record<string, unknown>;
  getEvents(): TelemetryEnvelope[];
  getDroppedCount?(): number;
  flush(): TelemetryEnvelope[];
  clear(): void;
}

/** Screen-reader and TTS live-region announcement dispatcher. */
export interface AccessibilityAnnouncer {
  announce(message: string, options?: { politeness?: 'polite' | 'assertive' }): void;
}

/** Synchronous Web Storage subset (`localStorage`/`sessionStorage`) injected for persistence or tests. */
export interface StorageBackendLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Namespaced, schema-versioned, TTL-aware key-value persistence helper. */
export interface PersistedStorage {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T, opts?: { ttlMs?: number }): boolean;
  remove(key: string): void;
  hydrateSlice<T extends Record<string, unknown>>(key: string, defaults: T): T;
}

/** Minimal Fetch `Response` subset consumed by DI JSON HTTP clients and backend registries. */
export interface HttpResponseLike {
  ok: boolean;
  status: number;
  headers?: { get?(name: string): string | null };
  json(): Promise<unknown>;
}

/** Injectable fetch-compatible HTTP transport function signature. */
export type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal }) => Promise<HttpResponseLike>;

export type { LogEntry, LogLevel, LogSink, StructuredLogger } from './logger.ts';
