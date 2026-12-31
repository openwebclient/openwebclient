import type { EventBus } from '@openwebclient/data-types/runtime';
import type { SsaiTimeline } from './ssaiTimeline.ts';
import type {
  ActiveAdBreakSnapshot,
  AdBreakState,
  AdDateRangeBound,
  BufferedChannelTransition,
  ChannelLivenessResult,
  LiveAdTransitionBuffer,
} from './types.ts';

const MAX_POD_ADS = 20;
const MAX_QUEUED_TRANSITIONS = 16;

/**
 * Derives `activeAdBreak` state continuously from `ssaiTimeline` and HLS
 * `#EXT-X-DATERANGE` / SCTE-35 bounds (never relying solely on `adPodEnd`).
 */
export const reconcileActiveAdBreak = ({
  streamTimeSec,
  timeline = null,
  dateRanges = [],
  adBreakState = null,
}: {
  streamTimeSec: number;
  timeline?: SsaiTimeline | null;
  dateRanges?: ReadonlyArray<AdDateRangeBound>;
  adBreakState?: AdBreakState | null;
}): ActiveAdBreakSnapshot => {
  const t = Number.isFinite(streamTimeSec) && streamTimeSec >= 0 ? streamTimeSec : 0;
  const ssaiRange = timeline?.getAdRangeAtStreamTime(t) ?? null;
  const dateRange =
    dateRanges.find(
      (r) => Number.isFinite(r.startSec) && Number.isFinite(r.endSec) && r.endSec > r.startSec && t >= r.startSec && t < r.endSec,
    ) ?? null;
  const bound = ssaiRange ?? dateRange;

  if (!bound) {
    return {
      active: false,
      breakId: null,
      source: 'none',
      startSec: 0,
      endSec: 0,
      remainingSec: 0,
      adIndex: 0,
      totalAds: 0,
    };
  }

  const clampInt = (v: unknown, min: number, max: number, fb: number): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= min ? Math.min(max, Math.floor(v)) : fb;

  const totalAds = clampInt(adBreakState?.totalAds, 1, MAX_POD_ADS, 1);
  const adIndex = clampInt(adBreakState?.adIndex, 0, totalAds - 1, 0);

  return {
    active: true,
    breakId: bound.id,
    source: ssaiRange ? 'ssai-timeline' : 'daterange-scte35',
    startSec: bound.startSec,
    endSec: bound.endSec,
    remainingSec: Number(Math.max(0, bound.endSec - t).toFixed(3)),
    adIndex,
    totalAds,
  };
};

/**
 * Buffers `stream:ended` and `channel:raid` transitions arriving during `AD_BREAK`
 * and drains them on pod exit after re-resolving live channel state.
 */
export const createLiveAdTransitionBuffer = ({
  eventBus = null,
}: {
  eventBus?: EventBus | null;
} = {}): LiveAdTransitionBuffer => {
  let inAdBreak = false;
  const queue: BufferedChannelTransition[] = [];

  const enqueue = (
    event: Omit<BufferedChannelTransition, 'timestamp'>,
  ): { buffered: boolean; transition: BufferedChannelTransition } => {
    const transition: BufferedChannelTransition = { ...event, timestamp: Date.now() };
    if (!inAdBreak) return { buffered: false, transition };
    if (queue.length >= MAX_QUEUED_TRANSITIONS) queue.shift();
    queue.push(transition);
    return { buffered: true, transition };
  };

  const drainAndResolve = async (
    resolveLiveness: (channelId: string) => Promise<ChannelLivenessResult> | ChannelLivenessResult,
  ): Promise<ChannelLivenessResult | null> => {
    inAdBreak = false;
    if (queue.length === 0) return null;

    const drained = queue.splice(0, queue.length);
    const latest = drained[drained.length - 1];
    if (!latest) return null;

    const targetId = latest.type === 'channel:raid' && latest.targetChannelId ? latest.targetChannelId : latest.channelId;
    const result = await resolveLiveness(targetId);
    eventBus?.emit('ads:transition-resolved', { transition: latest, result });
    return result;
  };

  return Object.freeze({
    isInAdBreak: () => inAdBreak,
    setAdBreakActive: (active: boolean) => { inAdBreak = Boolean(active); },
    enqueue,
    drainAndResolve,
    getQueued: () => queue.slice(),
  });
};
