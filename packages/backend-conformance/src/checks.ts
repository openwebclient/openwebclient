import type { MediaBackendContract } from '@openwebclient/data-types/backend';
import { isRecord } from '@openwebclient/primitives/guards';
import {
  createL0Envelope,
  createPlaybackSourceDescriptor,
  isL0ResourceEnvelope,
  isPlaybackSourceDescriptor,
} from '@openwebclient/backend-contract/l0';

/** Outcome recorded for a single conformance assertion step. */
export interface ConformanceCheckResult {
  readonly name: string;
  readonly passed: boolean;
  readonly detail: string;
}

/** Records one named assertion result into `checks`, catching thrown errors into failure details. */
export const recordConformanceCheck = async (
  checks: ConformanceCheckResult[],
  name: string,
  fn: () => Promise<string> | string,
): Promise<void> => {
  try {
    checks.push(Object.freeze({ name, passed: true, detail: await fn() }));
  } catch (err: unknown) {
    checks.push(Object.freeze({ name, passed: false, detail: err instanceof Error ? err.message : String(err) }));
  }
};

/** Extracts a representative sample item ID from a catalog home feed or returns `fallbackId`. */
export const resolveConformanceSampleItemId = (feed: Record<string, unknown>, fallbackId?: string): string => {
  if (fallbackId) return fallbackId;
  const hero = feed['hero'];
  if (isRecord(hero) && typeof hero['id'] === 'string' && hero['id']) return hero['id'];

  const rails = feed['rails'];
  if (!Array.isArray(rails)) return 'feature-001';

  for (const rail of rails) {
    if (!isRecord(rail) || !Array.isArray(rail['items'])) continue;
    const first = rail['items'][0];
    if (isRecord(first) && typeof first['id'] === 'string' && first['id']) return first['id'];
  }
  return 'feature-001';
};

/** Validates playback info fields and wraps them in a `PlaybackSourceDescriptor` L0 envelope. */
export const verifyConformancePlaybackInfo = (
  adapter: MediaBackendContract,
  info: unknown,
  itemId: string,
): string => {
  if (!isRecord(info)) throw new Error('resolvePlaybackInfo must return an object');
  const streamUrl = info['streamUrl'];
  const format = info['format'];
  if (typeof streamUrl !== 'string' || !streamUrl) throw new Error('Playback info missing streamUrl');

  const protocol = typeof format === 'string' && format ? format : 'hls';
  const descriptor = createPlaybackSourceDescriptor({
    url: streamUrl,
    protocol,
    container: typeof info['container'] === 'string' ? info['container'] : protocol,
    videoCodec: typeof info['videoCodec'] === 'string' ? info['videoCodec'] : null,
    audioCodec: typeof info['audioCodec'] === 'string' ? info['audioCodec'] : null,
  });

  if (!isPlaybackSourceDescriptor(descriptor)) throw new Error('Invalid PlaybackSourceDescriptor');
  const envObj = createL0Envelope({
    providerId: adapter.id,
    resourceType: 'media',
    id: itemId,
    title: 'Playback Source',
    capabilities: adapter.capabilities,
    payload: descriptor,
  });
  if (!isL0ResourceEnvelope(envObj)) throw new Error('Invalid playback L0 envelope');
  return `Normalized playback descriptor (${descriptor.protocol})`;
};
