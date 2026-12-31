import { isRecord } from '@openwebclient/primitives/guards';
import type {
  SubtitleDiagnosticState,
  SubtitleDiagnosticStatus,
  SubtitleFallbackResolution,
  SubtitleFallbackResolverPort,
  SubtitleRecoveryAction,
  SubtitleTrackDeliveryDescriptor,
} from '@openwebclient/data-types/media';

export type {
  SubtitleDiagnosticState,
  SubtitleDiagnosticStatus,
  SubtitleFallbackResolution,
  SubtitleFallbackResolverPort,
  SubtitleRecoveryAction,
  SubtitleTrackDeliveryDescriptor,
};

/** Constructs a frozen, normalized `SubtitleTrackDeliveryDescriptor`. */
export const createSubtitleTrackDeliveryDescriptor = (
  input: SubtitleTrackDeliveryDescriptor,
): SubtitleTrackDeliveryDescriptor =>
  Object.freeze({
    ...input,
    fallbackUrls: Object.freeze([...input.fallbackUrls]),
  });

/** Sound runtime type guard verifying `value` conforms to `SubtitleTrackDeliveryDescriptor`. */
export const isSubtitleTrackDeliveryDescriptor = (
  value: unknown,
): value is SubtitleTrackDeliveryDescriptor => {
  if (!isRecord(value)) return false;
  const fallbackUrls = value['fallbackUrls'];
  return (
    typeof value['id'] === 'string' &&
    value['id'].length > 0 &&
    typeof value['language'] === 'string' &&
    typeof value['label'] === 'string' &&
    typeof value['codec'] === 'string' &&
    value['codec'].length > 0 &&
    typeof value['format'] === 'string' &&
    value['format'].length > 0 &&
    typeof value['requiresServerBurnIn'] === 'boolean' &&
    Array.isArray(fallbackUrls) &&
    fallbackUrls.every((u) => typeof u === 'string' && u.length > 0)
  );
};
