import {
  CIRCUIT_STATE,
  DEFAULT_CIRCUIT_POLICY,
  type CircuitBreakerPolicy,
  type CircuitState,
} from '../protocol/index.ts';

/** Snapshot of circuit-breaker diagnostics exposed via `/health` and tests. */
export interface CircuitBreakerSnapshot {
  readonly state: CircuitState;
  readonly consecutiveFailures: number;
  readonly openedAt: number | null;
  readonly halfOpenInFlight: number;
}

/** Fail-fast upstream circuit breaker protecting the gateway against dead LAN servers. */
export interface CircuitBreaker {
  canExecute(): boolean;
  recordSuccess(): void;
  recordFailure(): void;
  getState(): CircuitState;
  getSnapshot(): CircuitBreakerSnapshot;
}

/** Creates a deterministic `closed -> open -> half-open -> closed` circuit breaker. */
export const createCircuitBreaker = (
  policyOverride: Partial<CircuitBreakerPolicy> = {},
  now: () => number = () => Date.now(),
): CircuitBreaker => {
  const policy: CircuitBreakerPolicy = {
    failureThreshold: Math.max(1, policyOverride.failureThreshold ?? DEFAULT_CIRCUIT_POLICY.failureThreshold),
    openDurationMs: Math.max(1, policyOverride.openDurationMs ?? DEFAULT_CIRCUIT_POLICY.openDurationMs),
    halfOpenMaxProbes: Math.max(1, policyOverride.halfOpenMaxProbes ?? DEFAULT_CIRCUIT_POLICY.halfOpenMaxProbes),
  };

  let state: CircuitState = CIRCUIT_STATE.CLOSED;
  let consecutiveFailures = 0;
  let openedAt: number | null = null;
  let halfOpenInFlight = 0;

  const evaluateState = (): CircuitState => {
    if (state === CIRCUIT_STATE.OPEN && openedAt !== null && now() - openedAt >= policy.openDurationMs) {
      state = CIRCUIT_STATE.HALF_OPEN;
      halfOpenInFlight = 0;
    }
    return state;
  };

  return Object.freeze({
    canExecute(): boolean {
      const current = evaluateState();
      if (current === CIRCUIT_STATE.CLOSED) return true;
      if (current === CIRCUIT_STATE.OPEN) return false;
      if (halfOpenInFlight < policy.halfOpenMaxProbes) {
        halfOpenInFlight += 1;
        return true;
      }
      return false;
    },
    recordSuccess(): void {
      state = CIRCUIT_STATE.CLOSED;
      consecutiveFailures = 0;
      openedAt = null;
      halfOpenInFlight = 0;
    },
    recordFailure(): void {
      const current = evaluateState();
      if (current === CIRCUIT_STATE.HALF_OPEN) {
        state = CIRCUIT_STATE.OPEN;
        openedAt = now();
        halfOpenInFlight = 0;
        consecutiveFailures = policy.failureThreshold;
        return;
      }

      consecutiveFailures += 1;
      if (consecutiveFailures >= policy.failureThreshold) {
        state = CIRCUIT_STATE.OPEN;
        openedAt = now();
      }
    },
    getState: () => evaluateState(),
    getSnapshot: (): CircuitBreakerSnapshot => ({
      state: evaluateState(),
      consecutiveFailures,
      openedAt,
      halfOpenInFlight,
    }),
  });
};
