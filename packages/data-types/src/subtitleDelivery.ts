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
