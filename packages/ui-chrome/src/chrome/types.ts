import type { ErrorRecoveryAction, ErrorSeverity } from '@openwebclient/data-types/error';

/** Declarative definition for one Interactive Guided Walkthrough quest step (`RFC-005 §4.3`). */
export interface GuidedTourStep { readonly id: string; readonly stepNumber: number; readonly title: string; readonly why: string; readonly ctaLabel: string }

/** Minimal persistence storage contract for remembering 1-click Guided Tour dismissal safely. */
export interface GuidedTourStorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }

/** Immutable completion & dismissal snapshot exposed by `<sbc-guided-tour>`. */
export interface GuidedTourSnapshot { readonly dismissed: boolean; readonly completedSteps: ReadonlyArray<string>; readonly completedCount: number; readonly totalCount: number; readonly allDone: boolean }

/** Single metric key/value pair displayed inside a `<sbc-persona-lens>` role panel. */
export interface PersonaLensMetric { readonly label: string; readonly value: string }

/** Declarative stakeholder persona entry rendered by `<sbc-persona-lens>`. */
export interface PersonaLensEntry { readonly id: string; readonly label: string; readonly headline: string; readonly summary: string; readonly metrics: ReadonlyArray<PersonaLensMetric>; readonly highlights: ReadonlyArray<string> }

/** Supported recovery CTA actions emitted by `<sbc-error-screen>`. */
export type ErrorScreenRecoveryAction = ErrorRecoveryAction;

/** Declarative CTA button configuration for `<sbc-error-screen>`. */
export interface ErrorScreenActionConfig {
  readonly action: ErrorScreenRecoveryAction;
  readonly label: string;
  readonly primary?: boolean;
}

/** Structured error code, category, user message, correlation ID, and recovery CTA config rendered by `SbcErrorScreen`. */
export interface ErrorScreenInfo {
  readonly code?: string;
  readonly category?: string;
  readonly title?: string;
  readonly severity?: ErrorSeverity;
  readonly message?: string;
  readonly correlationId?: string;
  readonly retryable?: boolean;
  readonly actions?: ReadonlyArray<ErrorScreenActionConfig>;
  readonly autoFocus?: boolean;
}
