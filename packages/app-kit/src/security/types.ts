/** Union of server-enforced playback entitlement `BEX-*` restriction codes. */
export type BexErrorCode =
  | 'BEX-STREAM-LIMIT-REACHED'
  | 'BEX-PREMIUM-REQUIRED'
  | 'BEX-MATURED-CONTENT'
  | 'BEX-GEO-LOCATION';

/** Structured UI remediation action identifier associated with a server `BEX-*` gate. */
export type BexGateAction =
  | 'release-other-stream'
  | 'upgrade-plan'
  | 'enter-maturity-pin'
  | 'dismiss-geo-notice';

/** UI-ready playback restriction state mapped directly from a server `BEX-*` response. */
export interface BexUiGateState {
  readonly blocked: true;
  readonly code: BexErrorCode;
  readonly httpStatus: 403 | 429;
  readonly title: string;
  readonly message: string;
  readonly ctaAction: BexGateAction;
  readonly ctaLabel: string;
  readonly requiresPin?: boolean;
  readonly pinLength?: number;
  readonly activeStreams?: number;
  readonly maxConcurrentStreams?: number;
}

/** Zero-trust OAuth 2.1 + PKCE token-family session held in memory for playback authorization. */
export interface ZeroTrustSession {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly familyId: string;
  readonly generation: number;
  readonly expiresInSec: number;
}

/** Normalized outcome returned by playback authorization requests to the Security Plane. */
export interface PlaybackAuthorizationResult {
  readonly authorized: boolean;
  readonly statusCode: number;
  readonly leaseId?: string;
  readonly signedManifestUrl?: string;
  readonly edgeSignedCookies?: Readonly<Record<string, string>>;
  readonly cloudfrontCookies?: Readonly<Record<string, string>>;
  readonly playbackToken?: string;
  readonly drmLicenseToken?: string;
  readonly gate?: BexUiGateState;
  readonly message: string;
}

/** Configuration for the optional OpenClient Security Plane HTTP DI client. */
export interface SecurityPlaneClientOptions {
  readonly baseUrl: string;
  readonly fetchImpl?: typeof fetch | undefined;
}

/** Standard JSON envelope returned by OpenClient Security Plane endpoints. */
export interface SecurityPlaneEnvelope<T = Record<string, unknown>> {
  readonly code: number;
  readonly type: string;
  readonly message: string;
  readonly data?: T;
}

/** Playback authorization request forwarded to the authoritative Security Plane lease API. */
export interface SecurityPlanePlaybackRequest {
  readonly accessToken: string;
  readonly mediaId: string;
  readonly requiresPremium?: boolean;
  readonly maturityRating?: 'G' | 'PG' | 'PG-13' | 'TV-MA';
  readonly allowedCountries?: ReadonlyArray<string>;
}

/** User entitlement profile attached when approving an RFC 8628 device activation. */
export interface SecurityPlaneEntitlements {
  readonly isPremium?: boolean;
  readonly maxConcurrentStreams?: number;
  readonly maxMaturityRating?: 'G' | 'PG' | 'PG-13' | 'TV-MA';
  readonly countryCode?: string;
}

/** Second-screen approval payload sent to `/v1/device-auth/approve`. */
export interface SecurityPlaneApproveRequest {
  readonly userCode: string;
  readonly userId: string;
  readonly approve?: boolean;
  readonly entitlements?: SecurityPlaneEntitlements;
}

/** Narrow HTTP DI contract connecting OpenClient SPAs to an optional zero-trust Security Plane. */
export interface SecurityPlaneClient {
  startDeviceAuth(deviceId: string, clientClass?: string): Promise<SecurityPlaneEnvelope>;
  approveDeviceCode(request: SecurityPlaneApproveRequest): Promise<SecurityPlaneEnvelope>;
  exchangeDeviceCode(deviceCode: string): Promise<SecurityPlaneEnvelope>;
  rotateRefreshToken(familyId: string, refreshToken: string): Promise<SecurityPlaneEnvelope>;
  authorizePlayback(request: SecurityPlanePlaybackRequest): Promise<SecurityPlaneEnvelope>;
  heartbeatLease(userId: string, leaseId: string): Promise<SecurityPlaneEnvelope>;
  releaseLease(userId: string, leaseId: string): Promise<SecurityPlaneEnvelope>;
}
