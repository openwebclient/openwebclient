import type { EventBus } from '@openwebclient/data-types/runtime';
import type { AdBeaconEntry, AdBreakState, AdCreative, AdPod } from './types.ts';

export type { AdBeaconEntry, AdBreakState, AdCreative, AdPod } from './types.ts';

const MAX_POD_ADS = 20;
const DEFAULT_MAX_BEACONS = 200;

export const createAdBreakManager = ({
  eventBus = null,
  beaconSink = null,
  maxBeacons = DEFAULT_MAX_BEACONS,
}: {
  eventBus?: EventBus | null;
  beaconSink?: ((entry: AdBeaconEntry) => void) | null;
  maxBeacons?: number;
} = {}) => {
  let activePod: AdPod | null = null;
  let adIndex = 0;
  let elapsedSec = 0;
  const firedQuartiles = new Set<string>();
  const beacons: AdBeaconEntry[] = [];
  const beaconCap = Number.isFinite(maxBeacons) && maxBeacons > 0 ? Math.floor(maxBeacons) : DEFAULT_MAX_BEACONS;

  const fireBeacon = (eventType: string, ad: AdCreative | null): AdBeaconEntry => {
    const entry: AdBeaconEntry = {
      eventType,
      adId: ad?.id ?? null,
      podId: activePod?.id ?? null,
      timestamp: Date.now(),
    };
    if (beacons.length >= beaconCap) beacons.shift();
    beacons.push(entry);
    if (typeof beaconSink === 'function') beaconSink(entry);
    if (eventBus) eventBus.emit(`ads:${eventType}`, entry);
    return entry;
  };

  const currentAd = (): AdCreative | null => {
    return activePod ? (activePod.ads[adIndex] ?? null) : null;
  };

  const getState = (): AdBreakState => {
    const ad = currentAd();
    const durationSec = ad?.durationSec || 0;
    const remainingSec = Math.max(0, durationSec - elapsedSec);
    const skipAfter = typeof ad?.skippableAfterSec === 'number' ? ad.skippableAfterSec : null;
    const canSkip = skipAfter !== null && elapsedSec >= skipAfter;

    return {
      active: Boolean(activePod && ad),
      podId: activePod?.id ?? null,
      adIndex,
      totalAds: activePod?.ads?.length ?? 0,
      currentAd: ad,
      elapsedSec,
      remainingSec,
      canSkip,
      skipCountdownSec: skipAfter !== null ? Math.max(0, skipAfter - elapsedSec) : null,
    };
  };

  const startPod = (pod: AdPod): AdBreakState => {
    const validAds = (pod && Array.isArray(pod.ads) ? pod.ads : [])
      .filter((a) => a && Number.isFinite(a.durationSec) && a.durationSec > 0)
      .slice(0, MAX_POD_ADS)
      .map((a) => ({
        ...a,
        skippableAfterSec:
          typeof a.skippableAfterSec === 'number' && Number.isFinite(a.skippableAfterSec) && a.skippableAfterSec >= 0
            ? a.skippableAfterSec
            : null,
      }));
    if (validAds.length === 0) throw new Error('Ad pod must contain at least one ad.');

    activePod = { id: pod.id, ads: validAds };
    adIndex = 0;
    elapsedSec = 0;
    firedQuartiles.clear();

    const ad = currentAd();
    fireBeacon('impression', ad);
    fireBeacon('start', ad);
    return getState();
  };

  const nextAdOrFinish = (): void => {
    if (!activePod) return;
    if (adIndex + 1 < activePod.ads.length) {
      adIndex += 1;
      elapsedSec = 0;
      firedQuartiles.clear();
      const next = currentAd();
      fireBeacon('impression', next);
      fireBeacon('start', next);
    } else {
      const finishedPod = activePod;
      activePod = null;
      adIndex = 0;
      elapsedSec = 0;
      if (eventBus) eventBus.emit('ads:pod-complete', { podId: finishedPod.id });
    }
  };

  const advance = (deltaSec: number): AdBreakState => {
    const ad = currentAd();
    if (!ad) return getState();
    elapsedSec = Math.min(ad.durationSec, elapsedSec + Math.max(0, Number(deltaSec) || 0));
    const ratio = ad.durationSec > 0 ? elapsedSec / ad.durationSec : 1;

    if (ratio >= 0.25 && !firedQuartiles.has('firstQuartile')) { firedQuartiles.add('firstQuartile'); fireBeacon('firstQuartile', ad); }
    if (ratio >= 0.5 && !firedQuartiles.has('midpoint')) { firedQuartiles.add('midpoint'); fireBeacon('midpoint', ad); }
    if (ratio >= 0.75 && !firedQuartiles.has('thirdQuartile')) { firedQuartiles.add('thirdQuartile'); fireBeacon('thirdQuartile', ad); }
    if (elapsedSec >= ad.durationSec) { fireBeacon('complete', ad); nextAdOrFinish(); }
    return getState();
  };

  const skipAd = () => {
    const st = getState();
    if (!st.active || !st.canSkip) {
      return { skipped: false, reason: 'Ad is not skippable yet.' };
    }
    fireBeacon('skip', st.currentAd);
    nextAdOrFinish();
    return { skipped: true, state: getState() };
  };

  return Object.freeze({
    getState, startPod, advance, skipAd,
    getBeacons: () => beacons.slice(),
  });
};
