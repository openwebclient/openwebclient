/** Diagnostic state classifying subtitle delivery and fallback resolution outcomes. */
export type SubtitleDiagnosticState =
  | 'ok'
  | 'fallback-active'
  | 'bitmap-burnin-required'
  | 'extraction-failed';

/** Actionable player recovery hint surfaced alongside subtitle diagnostics. */
export type SubtitleRecoveryAction = 'retry' | 'transcode-burn-in';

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
