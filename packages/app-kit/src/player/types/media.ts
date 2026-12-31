import type { PlayerCommand } from '@openwebclient/data-types/player';

/** Command payload emitted by `<sbc-video-player>` transport controls. */
export interface PlayerActionDetail {
  readonly command?: PlayerCommand;
  readonly subtitleTrack?: string;
  readonly audioTrack?: string;
  readonly rate?: number;
}

/** Structural season input accepted by `buildEpisodeDrawerSeasons`. */
export interface RawSeasonLike {
  readonly id?: string;
  readonly title?: string;
}

/** Structural episode input accepted by `buildEpisodeDrawerSeasons`. */
export interface RawEpisodeLike {
  readonly id: string;
  readonly title: string;
  readonly seasonId?: string;
  readonly episodeNumber?: number;
  readonly durationLabel?: string;
  readonly progressPct?: number;
}

/** Tiled JPEG Trickplay metadata describing sprite sheets for instant hover scrubbing. */
export interface TrickplayManifest {
  readonly serverUrl: string;
  readonly itemId: string;
  readonly width: number;
  readonly height: number;
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly thumbnailCount: number;
  readonly intervalMs: number;
  readonly mediaSourceId?: string;
}

/** Resolved sprite sheet URL and CSS pixel offsets for rendering a Trickplay hover tile. */
export interface TrickplayTileFrame {
  readonly spriteUrl: string;
  readonly sheetIndex: number;
  readonly tileIndex: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
  readonly backgroundPosition: string;
  readonly backgroundSize: string;
  readonly clampedTimeSec: number;
}

/** Normalized MediaSegment entry (`Intro`/`Outro`/`Recap`/`Commercial`/`Preview`). */
export interface MediaSegmentRecord {
  readonly id: string;
  readonly type: 'Intro' | 'Outro' | 'Recap' | 'Commercial' | 'Preview' | 'Unknown';
  readonly startSec: number;
  readonly endSec: number;
}

/** Raw Jellyfin `/MediaSegments/{itemId}` entry shape using 100-nanosecond ticks. */
export interface RawMediaSegmentDto {
  readonly Id?: string;
  readonly Type?: string;
  readonly StartTicks?: number;
  readonly EndTicks?: number;
}

/** Policy controlling automatic vs. prompt-only skipping for MediaSegments. */
export interface SegmentSkipPolicy {
  readonly autoSkipIntro?: boolean;
  readonly autoSkipOutro?: boolean;
  readonly autoSkipRecap?: boolean;
}

/** Evaluation verdict for the current playback position against loaded MediaSegments. */
export interface SegmentSkipEvaluation {
  readonly activeSegment: MediaSegmentRecord | null;
  readonly shouldAutoSkip: boolean;
  readonly targetSeekSec: number | null;
  readonly buttonLabel: string | null;
}
