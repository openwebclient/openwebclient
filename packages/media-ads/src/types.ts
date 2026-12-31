/** Single linear ad creative with duration in seconds and optional skip threshold. */
export interface AdCreative {
  id: string;
  durationSec: number;
  skippableAfterSec?: number | null;
}

/** Ordered sequence of ad creatives scheduled within one ad break pod. */
export interface AdPod {
  id: string;
  ads: AdCreative[];
}

/** Timestamped tracking beacon emitted during ad pod playback lifecycle. */
export interface AdBeaconEntry {
  eventType: string;
  adId: string | null;
  podId: string | null;
  timestamp: number;
}

/** Snapshot of active ad pod progress, remaining duration, and skip eligibility. */
export interface AdBreakState {
  active: boolean;
  podId: string | null;
  adIndex: number;
  totalAds: number;
  currentAd: AdCreative | null;
  elapsedSec: number;
  remainingSec: number;
  canSkip: boolean;
  skipCountdownSec: number | null;
}

/** Linear video asset variant declared inside a VAST `<MediaFile>` element. */
export interface VastMediaFile {
  url: string;
  type: string;
  bitrate?: number;
  width?: number;
  height?: number;
}

/** Parsed VAST linear ad creative with impression URLs, tracking beacons, and media files. */
export interface VastParsedAd extends AdCreative {
  title: string;
  impressions: string[];
  trackingEvents: Record<string, string[]>;
  mediaFiles: VastMediaFile[];
  clickThroughUrl: string | null;
  wrapperTagUri?: string | null;
}

/** Parsed VAST 3.0/4.x response exposing creatives and conversion to an `AdPod`. */
export interface ParsedVastResponse {
  version: string;
  ads: VastParsedAd[];
  toAdPod(podId?: string): AdPod;
}

/** HLS `#EXT-X-DATERANGE` or SCTE-35 ad break boundary in stream seconds. */
export interface AdDateRangeBound {
  id: string;
  startSec: number;
  endSec: number;
  scte35Cmd?: string;
}

/** Timeline-reconciled ad break overlay snapshot (never event-only `adPodEnd`). */
export interface ActiveAdBreakSnapshot {
  active: boolean;
  breakId: string | null;
  source: 'ssai-timeline' | 'daterange-scte35' | 'none';
  startSec: number;
  endSec: number;
  remainingSec: number;
  adIndex: number;
  totalAds: number;
}

/** Buffered live-channel terminal or raid transition deferred during `AD_BREAK`. */
export interface BufferedChannelTransition {
  type: 'stream:ended' | 'channel:raid';
  channelId: string;
  targetChannelId?: string;
  reason?: string;
  timestamp: number;
}

/** Result of post-ad live channel liveness re-resolution. */
export interface ChannelLivenessResult {
  live: boolean;
  channelId: string;
  streamUrl?: string;
  redirectChannelId?: string;
}

/** Transition buffer deferring `stream:ended`/`channel:raid` until ad break exit. */
export interface LiveAdTransitionBuffer {
  isInAdBreak(): boolean;
  setAdBreakActive(active: boolean): void;
  enqueue(event: Omit<BufferedChannelTransition, 'timestamp'>): {
    buffered: boolean;
    transition: BufferedChannelTransition;
  };
  drainAndResolve(
    resolveLiveness: (channelId: string) => Promise<ChannelLivenessResult> | ChannelLivenessResult,
  ): Promise<ChannelLivenessResult | null>;
  getQueued(): readonly BufferedChannelTransition[];
}
