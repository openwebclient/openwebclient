import type { MediaBackendContract } from '@openwebclient/data-types/backend';
import { isRecord } from '@openwebclient/primitives/guards';
import { assertMediaBackendContract } from '@openwebclient/backend-contract/contract';
import { HttpApiError } from '@openwebclient/backend-contract/httpErrors';
import { createL0CollectionEnvelope, isL0ResourceEnvelope, normalizeContractError } from '@openwebclient/backend-contract/l0';
import {
  recordConformanceCheck,
  resolveConformanceSampleItemId,
  verifyConformancePlaybackInfo,
  type ConformanceCheckResult,
} from './checks.ts';

export type { ConformanceCheckResult };

/** Execution mode for `runBackendContractConformance`. */
export type ConformanceMode = 'mock' | 'live';

/** Configuration options for `runBackendContractConformance`. */
export interface ConformanceOptions {
  readonly mode?: ConformanceMode;
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly liveGateBehavior?: 'skip' | 'throw';
  readonly sampleItemId?: string;
  readonly throwOnFailure?: boolean;
}

/** Structured summary report emitted by `runBackendContractConformance`. */
export interface ConformanceRunReport {
  readonly ok: boolean;
  readonly mode: ConformanceMode;
  readonly skipped: boolean;
  readonly reason?: string;
  readonly providerId: string;
  readonly passed: number;
  readonly failed: number;
  readonly checks: ReadonlyArray<ConformanceCheckResult>;
}

/** Factory callback creating or resolving the backend adapter under test. */
export type ConformanceAdapterFactory = (
  mode: ConformanceMode,
) => MediaBackendContract | Promise<MediaBackendContract>;

/** Runs deterministic L0 envelope, capability, auth, catalog, playback, and error conformance checks. */
export const runBackendContractConformance = async (
  createAdapter: ConformanceAdapterFactory,
  options: ConformanceOptions = {},
): Promise<ConformanceRunReport> => {
  const mode: ConformanceMode = options.mode ?? 'mock';
  const env = options.env ?? (typeof process !== 'undefined' && process.env ? process.env : {});
  if (mode === 'live' && env['LIVE_PROVIDERS'] !== '1') {
    if (options.liveGateBehavior === 'throw') throw new Error('LIVE_PROVIDERS=1 must be set to execute live backend conformance checks.');
    return Object.freeze({ ok: true, mode, skipped: true, reason: 'LIVE_PROVIDERS=1 gate is not enabled', providerId: '', passed: 0, failed: 0, checks: Object.freeze([]) });
  }

  const adapter = await createAdapter(mode);
  const checks: ConformanceCheckResult[] = [];
  let resolvedItemId = options.sampleItemId ?? 'feature-001';

  await recordConformanceCheck(checks, 'contract-domains', () => {
    assertMediaBackendContract(adapter);
    return `Verified 10 required domains on "${adapter.id}"`;
  });

  await recordConformanceCheck(checks, 'capability-flags', () => {
    const entries = Object.entries(adapter.capabilities);
    for (const [flag, val] of entries) { if (typeof val !== 'boolean') throw new Error(`Capability "${flag}" must be boolean`); }
    return `Validated ${entries.length} boolean capability flags`;
  });

  await recordConformanceCheck(checks, 'auth-session', async () => {
    const getSession = Reflect.get(adapter.auth, 'getSession');
    if (typeof getSession !== 'function') throw new Error('auth.getSession is missing');
    if (!isRecord(await Reflect.apply(getSession, adapter.auth, []))) throw new Error('auth.getSession must return an object');
    return 'auth.getSession returned session object';
  });

  await recordConformanceCheck(checks, 'catalog-l0-envelope', async () => {
    const getHomeFeed = Reflect.get(adapter.catalog, 'getHomeFeed');
    if (typeof getHomeFeed !== 'function') throw new Error('catalog.getHomeFeed is missing');

    const feed: unknown = await Reflect.apply(getHomeFeed, adapter.catalog, []);
    if (!isRecord(feed) || !Array.isArray(feed['rails'])) throw new Error('catalog.getHomeFeed must return { rails: [] }');
    resolvedItemId = resolveConformanceSampleItemId(feed, options.sampleItemId);

    const envelope = createL0CollectionEnvelope({ providerId: adapter.id, resourceType: 'collection', id: 'home-rails', title: 'Home Rails', items: feed['rails'], capabilities: adapter.capabilities, meta: { correlationId: 'conformance-catalog' } });
    if (!isL0ResourceEnvelope(envelope)) throw new Error('Invalid L0 collection envelope');
    return `Wrapped ${feed['rails'].length} rails in L0 envelope`;
  });

  await recordConformanceCheck(checks, 'playback-l0-descriptor', async () => {
    const resolvePlaybackInfo = Reflect.get(adapter.playback, 'resolvePlaybackInfo');
    if (typeof resolvePlaybackInfo !== 'function') throw new Error('playback.resolvePlaybackInfo is missing');
    return verifyConformancePlaybackInfo(adapter, await Reflect.apply(resolvePlaybackInfo, adapter.playback, [resolvedItemId]), resolvedItemId);
  });

  await recordConformanceCheck(checks, 'error-normalization', () => {
    const upstream = new HttpApiError('Upstream rate limit', { status: 429, code: 'RATE_LIMITED', domain: 'catalog', retryable: true });
    const norm = normalizeContractError(upstream, { providerId: adapter.id, correlationId: 'conformance-err' });
    if (norm.status !== 429 || !norm.retryable || norm.providerId !== adapter.id) throw new Error('Error normalization mismatch');
    return `Normalized ${norm.code} (${norm.status})`;
  });

  const passed = checks.filter((c) => c.passed).length;
  const failed = checks.length - passed;
  const report: ConformanceRunReport = Object.freeze({ ok: failed === 0, mode, skipped: false, providerId: adapter.id, passed, failed, checks: Object.freeze(checks) });
  if (!report.ok && options.throwOnFailure) {
    throw new Error(`Backend contract conformance failed for "${adapter.id}": ${checks.filter((c) => !c.passed).map((c) => `${c.name}: ${c.detail}`).join('; ')}`);
  }
  return report;
};
