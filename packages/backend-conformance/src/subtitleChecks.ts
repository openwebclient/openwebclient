import { isSubtitleTrackDeliveryDescriptor } from '@openwebclient/backend-contract/l0';

const BITMAP_CODECS = new Set(['pgssub', 'dvdsub', 'dvbsub', 'hdmv_pgs_subtitle', 'dvd_subtitle', 'xsub']);

/** Validates that subtitle tracks adhere to `SubtitleTrackDeliveryDescriptor` invariants. */
export const verifySubtitleTrackDeliveryDescriptors = (
  tracks: ReadonlyArray<unknown>,
): string => {
  for (const track of tracks) {
    if (!isSubtitleTrackDeliveryDescriptor(track)) {
      throw new Error('Invalid SubtitleTrackDeliveryDescriptor');
    }

    const isBitmap = BITMAP_CODECS.has(track.codec.toLowerCase());
    if (isBitmap && !track.requiresServerBurnIn) {
      throw new Error(`Bitmap codec "${track.codec}" requires requiresServerBurnIn=true`);
    }
    if (!isBitmap && track.requiresServerBurnIn) {
      throw new Error(`Text codec "${track.codec}" must not set requiresServerBurnIn=true`);
    }
    if (!isBitmap && track.fallbackUrls.length === 0) {
      throw new Error(`Text track "${track.id}" requires non-empty ordered fallbackUrls`);
    }
  }
  return `Validated ${tracks.length} subtitle delivery descriptor(s)`;
};
