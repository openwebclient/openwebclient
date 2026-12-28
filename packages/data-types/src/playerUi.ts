/**
 * Structural contract for `VideoElementLike` wrappers that expose the underlying native media element.
 */
export interface MediaElementSourceLike {
  getMediaElement(): unknown;
}

/** Minimal Shaka audio track descriptor exposed by adaptive engines. */
export interface ShakaAudioTrackLike {
  id?: number;
  language?: string;
  label?: string | null;
  active?: boolean;
}

/** Minimal Shaka text track descriptor exposed for live and VOD caption selection. */
export interface ShakaTextTrackLike {
  id?: number;
  language?: string;
  label?: string | null;
  originalTextId?: string | null;
  mimeType?: string | null;
  active?: boolean;
}

/** Structural contract for a Shaka Player instance controlling ABR, audio, and text tracks (v4 & v5). */
export interface ShakaPlayerInstanceLike {
  attach?(video: unknown): Promise<void>;
  configure?(config: Record<string, unknown>): boolean | void;
  load(streamUrl: string): Promise<void>;
  addEventListener?(type: string, listener: (ev: unknown) => void): void;
  removeEventListener?(type: string, listener: (ev: unknown) => void): void;
  getVariantTracks?(): Array<{ active?: boolean; height?: number; bandwidth?: number; videoCodec?: string }>;
  getAudioTracks?(): ShakaAudioTrackLike[];
  selectAudioTrack?(track: ShakaAudioTrackLike): void;
  getAudioLanguages?(): string[];
  selectAudioLanguage?(lang: string): void;
  getTextTracks?(): ShakaTextTrackLike[];
  setTextTrackVisibility?(visible: boolean): void;
  selectTextLanguage?(lang: string): void;
  selectTextTrack?(track: ShakaTextTrackLike | null): void;
  isLive?(): boolean;
  seekRange?(): { start: number; end: number };
  getStats?(): unknown;
  destroy?(): Promise<void> | void;
}

/** Constructor signature for `shaka.Player` with static MSE capability check. */
export interface ShakaPlayerConstructorLike {
  new (video?: unknown): ShakaPlayerInstanceLike;
  isBrowserSupported?(): boolean;
  prototype?: { attach?: unknown };
}

/** Structural contract for the Shaka Player module namespace (`Player` + `polyfill`). */
export interface ShakaModuleLike {
  Player: ShakaPlayerConstructorLike;
  polyfill?: { installAll?: () => void };
}

/** Single playable episode entry displayed inside `<sbc-episode-drawer>`. */
export interface EpisodeDrawerItem {
  id: string;
  title: string;
  seasonNumber: number;
  episodeNumber: number;
  durationLabel?: string | undefined;
  summary?: string | undefined;
  thumbnailUrl?: string | undefined;
  progressPercent?: number | undefined;
}

/** Season grouping containing ordered episode entries for `<sbc-episode-drawer>`. */
export interface EpisodeDrawerSeason {
  seasonNumber: number;
  label: string;
  episodes: ReadonlyArray<EpisodeDrawerItem>;
}
