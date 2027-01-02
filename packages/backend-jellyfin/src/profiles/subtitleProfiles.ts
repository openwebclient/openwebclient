import { JELLYFIN_SUBTITLE_FORMAT, JELLYFIN_SUBTITLE_METHOD } from './mediaTokens.ts';
import type { JellyfinSubtitleProfileEntry, SubtitleProfileRule } from './types.ts';

/** Frozen registry of subtitle profile rules for probed browser device profiles. */
export const PROBED_SUBTITLE_RULES: readonly SubtitleProfileRule[] = Object.freeze([
  Object.freeze({ format: JELLYFIN_SUBTITLE_FORMAT.VTT, method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ format: JELLYFIN_SUBTITLE_FORMAT.SRT, method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({
    format: JELLYFIN_SUBTITLE_FORMAT.ASS,
    method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL,
    fallbackWithoutWasm: JELLYFIN_SUBTITLE_METHOD.ENCODE,
  }),
  Object.freeze({
    format: JELLYFIN_SUBTITLE_FORMAT.SSA,
    method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL,
    fallbackWithoutWasm: JELLYFIN_SUBTITLE_METHOD.ENCODE,
  }),
  Object.freeze({ format: JELLYFIN_SUBTITLE_FORMAT.PGSSUB, method: JELLYFIN_SUBTITLE_METHOD.ENCODE }),
]);

/** Frozen subtitle profile list for static Jellyfin device capability declarations. */
export const CAPABILITY_SUBTITLE_PROFILES: readonly JellyfinSubtitleProfileEntry[] = Object.freeze([
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.VTT, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.SRT, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.SUBRIP, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.ASS, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.SSA, Method: JELLYFIN_SUBTITLE_METHOD.EXTERNAL }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.PGSSUB, Method: JELLYFIN_SUBTITLE_METHOD.DROP }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.DVDSUB, Method: JELLYFIN_SUBTITLE_METHOD.DROP }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.SUB, Method: JELLYFIN_SUBTITLE_METHOD.DROP }),
  Object.freeze({ Format: JELLYFIN_SUBTITLE_FORMAT.DVBSUB, Method: JELLYFIN_SUBTITLE_METHOD.DROP }),
]);
