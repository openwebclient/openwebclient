import type { JsonHttpRequest } from '@openwebclient/backend-contract/types';
import {
  emptyTrickplayInfo,
  normalizeTrickplayMetadata,
  type TrickplayInfoResult,
} from './trickplayNormalize.ts';

/** Fetches item Trickplay metadata from Jellyfin REST API and resolves storyboard tile cues. */
export async function fetchTrickplayInfo(
  request: JsonHttpRequest,
  {
    origin,
    itemId,
    userId,
    mediaSourceId,
    preferredWidth,
    accessToken,
    trickplayMap,
  }: {
    origin: string;
    itemId: string;
    userId?: string | null;
    mediaSourceId?: string;
    preferredWidth?: number;
    accessToken?: string | null;
    trickplayMap?: unknown;
  },
): Promise<TrickplayInfoResult> {
  if (trickplayMap !== undefined) {
    return normalizeTrickplayMetadata({
      origin,
      itemId,
      ...(mediaSourceId !== undefined ? { mediaSourceId } : {}),
      trickplayMap,
      ...(preferredWidth !== undefined ? { preferredWidth } : {}),
      ...(accessToken !== undefined ? { accessToken } : {}),
    });
  }

  const path = userId
    ? `/Users/${encodeURIComponent(userId)}/Items/${encodeURIComponent(itemId)}`
    : `/Items/${encodeURIComponent(itemId)}`;

  try {
    const item = await request<Record<string, unknown>>('GET', path, { query: { Fields: 'Trickplay' } });
    return normalizeTrickplayMetadata({
      origin,
      itemId,
      ...(mediaSourceId !== undefined ? { mediaSourceId } : {}),
      trickplayMap: item ? Reflect.get(item, 'Trickplay') : undefined,
      ...(preferredWidth !== undefined ? { preferredWidth } : {}),
      ...(accessToken !== undefined ? { accessToken } : {}),
    });
  } catch {
    return emptyTrickplayInfo(itemId, mediaSourceId || itemId);
  }
}
