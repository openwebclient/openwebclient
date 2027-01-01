import { createEnumGuard, freezeEnumValues } from './enumGuard.ts';

/** Bitmap/image subtitle codecs that require server-side burn-in rather than client-side text rendering. */
export const IMAGE_SUBTITLE_CODECS: ReadonlySet<string> = new Set([
  'pgssub',
  'dvdsub',
  'dvbsub',
  'hdmv_pgs_subtitle',
  'dvd_subtitle',
  'xsub',
]);

/** Returns true when `codec` is a bitmap/image subtitle format requiring server burn-in. */
export const isImageSubtitleCodec = (codec?: string | null): boolean =>
  IMAGE_SUBTITLE_CODECS.has(String(codec ?? '').trim().toLowerCase());

/** Canonical subtitle delivery and fallback diagnostic states. */
export const SUBTITLE_DIAGNOSTIC_STATE = /*#__PURE__*/ Object.freeze({
  OK: 'ok',
  FALLBACK_ACTIVE: 'fallback-active',
  BITMAP_BURNIN_REQUIRED: 'bitmap-burnin-required',
  EXTRACTION_FAILED: 'extraction-failed',
} as const);

/** Diagnostic state classifying subtitle delivery and fallback resolution outcomes. */
export type SubtitleDiagnosticState =
  (typeof SUBTITLE_DIAGNOSTIC_STATE)[keyof typeof SUBTITLE_DIAGNOSTIC_STATE];

/** Ordered canonical subtitle diagnostic states. */
export const SUBTITLE_DIAGNOSTIC_STATES: readonly SubtitleDiagnosticState[] = freezeEnumValues(
  SUBTITLE_DIAGNOSTIC_STATE,
);

/** Runtime type guard verifying whether a value is a canonical `SubtitleDiagnosticState`. */
export const isSubtitleDiagnosticState = createEnumGuard(SUBTITLE_DIAGNOSTIC_STATES);

/** Canonical actionable player recovery hints surfaced alongside subtitle diagnostics. */
export const SUBTITLE_RECOVERY_ACTION = /*#__PURE__*/ Object.freeze({
  RETRY: 'retry',
  TRANSCODE_BURN_IN: 'transcode-burn-in',
} as const);

/** Actionable player recovery hint surfaced alongside subtitle diagnostics. */
export type SubtitleRecoveryAction =
  (typeof SUBTITLE_RECOVERY_ACTION)[keyof typeof SUBTITLE_RECOVERY_ACTION];

/** Ordered canonical subtitle recovery actions. */
export const SUBTITLE_RECOVERY_ACTIONS: readonly SubtitleRecoveryAction[] = freezeEnumValues(
  SUBTITLE_RECOVERY_ACTION,
);

/** Runtime type guard verifying whether a value is a canonical `SubtitleRecoveryAction`. */
export const isSubtitleRecoveryAction = createEnumGuard(SUBTITLE_RECOVERY_ACTIONS);

/** Structured subtitle delivery diagnostic status emitted by resolvers and players. */
export interface SubtitleDiagnosticStatus {
  readonly state: SubtitleDiagnosticState;
  readonly action: SubtitleRecoveryAction | null;
  readonly resolvedUrl: string | null;
  readonly attemptedUrls: ReadonlyArray<string>;
  readonly failureReason: string | null;
}

/** Provider-agnostic subtitle delivery descriptor with ordered fallback URLs and burn-in flag. */
export interface SubtitleTrackDeliveryDescriptor {
  readonly id: string;
  readonly language: string;
  readonly label: string;
  readonly codec: string;
  readonly format: 'vtt' | 'srt' | 'ass' | 'ttml' | (string & {});
  readonly fallbackUrls: ReadonlyArray<string>;
  readonly requiresServerBurnIn: boolean;
  readonly embedded?: boolean;
  readonly forced?: boolean;
  readonly default?: boolean;
}

/** Outcome returned by a `SubtitleFallbackResolverPort` implementation. */
export interface SubtitleFallbackResolution extends SubtitleDiagnosticStatus {
  readonly payload: string | null;
}

/** Provider-agnostic port for resolving subtitle tracks across ordered fallback URLs. */
export interface SubtitleFallbackResolverPort {
  resolveSubtitleTrack(
    descriptor: SubtitleTrackDeliveryDescriptor,
    signal?: AbortSignal,
  ): Promise<SubtitleFallbackResolution>;
}
