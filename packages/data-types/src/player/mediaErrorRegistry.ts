import type { ErrorTaxonomyCode } from '../error/types.ts';
import { MEDIA_ERROR_CODE, MEDIA_ERROR_NAME, type MediaErrorCode } from './enums.ts';

/** Descriptor metadata coupled to each HTML5 `MediaErrorCode`. */
export interface MediaErrorDescriptor {
  readonly code: MediaErrorCode;
  readonly name: string;
  readonly taxonomyCode: ErrorTaxonomyCode;
  readonly retryable: boolean;
  readonly defaultMessage: string;
}

const descriptor = (
  code: MediaErrorCode,
  name: string,
  taxonomyCode: ErrorTaxonomyCode,
  retryable: boolean,
  defaultMessage: string,
): MediaErrorDescriptor =>
  Object.freeze({ code, name, taxonomyCode, retryable, defaultMessage });

/** Exhaustive compile-time registry coupling every `MediaErrorCode` (`1..4`) to its metadata. */
export const MEDIA_ERROR_REGISTRY: Readonly<Record<MediaErrorCode, MediaErrorDescriptor>> = Object.freeze({
  [MEDIA_ERROR_CODE.ABORTED]: descriptor(
    MEDIA_ERROR_CODE.ABORTED,
    'MEDIA_ERR_ABORTED',
    'ERR-PLAY-001',
    true,
    'Media playback was aborted before completion.',
  ),
  [MEDIA_ERROR_CODE.NETWORK]: descriptor(
    MEDIA_ERROR_CODE.NETWORK,
    'MEDIA_ERR_NETWORK',
    'ERR-NET-001',
    true,
    'A network error interrupted media download.',
  ),
  [MEDIA_ERROR_CODE.DECODE]: descriptor(
    MEDIA_ERROR_CODE.DECODE,
    MEDIA_ERROR_NAME.DECODE,
    'ERR-PLAY-001',
    false,
    'Media decoding failed due to corrupted or unsupported stream data.',
  ),
  [MEDIA_ERROR_CODE.SRC_NOT_SUPPORTED]: descriptor(
    MEDIA_ERROR_CODE.SRC_NOT_SUPPORTED,
    'MEDIA_ERR_SRC_NOT_SUPPORTED',
    'ERR-PLAY-003',
    false,
    'No compatible media source or format is supported on this device.',
  ),
});

/** Looks up the canonical descriptor for a `MediaErrorCode`. */
export const getMediaErrorDescriptor = (code: MediaErrorCode): MediaErrorDescriptor =>
  MEDIA_ERROR_REGISTRY[code];
