import type { EventBus } from '@openwebclient/data-types/runtime';

/** Structural contract for an active Google PAL nonce manager instance. */
export interface PalNonceManagerLike {
  getNonce(): string;
  sendPlaybackStart?(): void;
  sendPlaybackEnd?(): void;
  sendAdClick?(): void;
  sendTouch?(event: unknown): void;
}

/** Structural contract for the Google Programmatic Access Library (PAL) SDK namespace. */
export interface PalSdkLike {
  NonceRequest: new () => Record<string, unknown>;
  NonceLoader: new (settings?: unknown) => {
    loadNonceManager(request: Record<string, unknown>): Promise<PalNonceManagerLike>;
  };
  ConsentSettings?: new () => Record<string, unknown>;
}

/** Dependency injection and player identity options for the PAL nonce adapter. */
export interface CreatePalNonceAdapterOptions {
  palSdk?: PalSdkLike | null;
  eventBus?: EventBus | null;
  playerType?: string;
  playerVersion?: string;
}

/** Playback context parameters submitted when generating a PAL ad nonce. */
export interface PalRequestParams {
  descriptionUrl: string;
  adWillAutoPlay?: boolean;
  adWillPlayMuted?: boolean;
  continuousPlayback?: boolean;
  allowStorage?: boolean;
  videoWidth?: number;
  videoHeight?: number;
}

const isPalSdkLike = (value: unknown): value is PalSdkLike => {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'NonceLoader' in value &&
      typeof value.NonceLoader === 'function' &&
      'NonceRequest' in value &&
      typeof value.NonceRequest === 'function',
  );
};

const resolveGlobalPalSdk = (): PalSdkLike | null => {
  if (typeof globalThis === 'undefined') return null;
  const google = Reflect.get(globalThis, 'google');
  if (!google || typeof google !== 'object') return null;

  const ima = Reflect.get(google, 'ima');
  if (!ima || typeof ima !== 'object') return null;
  const pal = Reflect.get(ima, 'pal');
  return isPalSdkLike(pal) ? pal : null;
};

/**
 * Dependency-injected Google Programmatic Access Library (PAL) nonce adapter
 * with deterministic graceful fallback when the PAL SDK is unavailable.
 */
export const createPalNonceAdapter = ({
  palSdk = null,
  eventBus = null,
  playerType = 'OpenClientShaka',
  playerVersion = '0.1.0',
}: CreatePalNonceAdapterOptions = {}) => {
  let activeManager: PalNonceManagerLike | null = null;
  let lastNonce: string | null = null;

  const generateNonce = async (params: PalRequestParams): Promise<{ nonce: string; sdkBacked: boolean }> => {
    const resolvedSdk = palSdk ?? resolveGlobalPalSdk();

    if (resolvedSdk && typeof resolvedSdk.NonceLoader === 'function') {
      const settings =
        typeof resolvedSdk.ConsentSettings === 'function' ? new resolvedSdk.ConsentSettings() : {};
      settings['allowStorage'] = params.allowStorage !== false;
      const loader = new resolvedSdk.NonceLoader(settings);

      const req = new resolvedSdk.NonceRequest();
      req['descriptionUrl'] = params.descriptionUrl;
      req['adWillAutoPlay'] = Boolean(params.adWillAutoPlay);
      req['adWillPlayMuted'] = Boolean(params.adWillPlayMuted);
      req['continuousPlayback'] = Boolean(params.continuousPlayback);

      req['playerType'] = playerType;
      req['playerVersion'] = playerVersion;
      if (params.videoWidth) req['videoWidth'] = params.videoWidth;
      if (params.videoHeight) req['videoHeight'] = params.videoHeight;

      activeManager = await loader.loadNonceManager(req);
      lastNonce = activeManager.getNonce();
      eventBus?.emit('ads:pal-nonce', { nonce: lastNonce, sdkBacked: true });
      return { nonce: lastNonce, sdkBacked: true };
    }

    lastNonce = `pal-fallback-${Date.now().toString(36)}`;
    activeManager = null;
    eventBus?.emit('ads:pal-nonce', { nonce: lastNonce, sdkBacked: false });
    return { nonce: lastNonce, sdkBacked: false };
  };

  return Object.freeze({
    generateNonce,
    getLastNonce: () => lastNonce,
    sendPlaybackStart: () => activeManager?.sendPlaybackStart?.(),
    sendPlaybackEnd: () => activeManager?.sendPlaybackEnd?.(),
    sendAdClick: () => activeManager?.sendAdClick?.(),
    sendTouch: (event: unknown) => activeManager?.sendTouch?.(event),
  });
};
