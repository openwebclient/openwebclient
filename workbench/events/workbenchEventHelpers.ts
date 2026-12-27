import {
  getEventDetailRecord,
  isObjectLike,
  readRecordNumber,
  readRecordString,
  type ClientRouter,
} from '#src/index.js';
import type { PlayItemSource } from '../actions/index.ts';
import type { WorkbenchPlayerActionDetail } from '../playerCommands.ts';
import type { WorkbenchSampleItem } from '../sampleItems.ts';

export function asSampleItem(value: unknown): WorkbenchSampleItem | null {
  if (!isObjectLike(value) || typeof Reflect.get(value, 'id') !== 'string' || typeof Reflect.get(value, 'streamUrl') !== 'string') {
    return null;
  }
  const holder: object = { item: value };
  return Reflect.get(holder, 'item');
}

export function normalizeStreamFormat(raw: unknown): 'dash' | 'hls' | 'direct' {
  const s = String(raw ?? 'dash');
  return s === 'hls' || s === 'direct' ? s : 'dash';
}

export function parsePlayerActionDetail(ev: Event): WorkbenchPlayerActionDetail | undefined {
  const detail = getEventDetailRecord(ev);
  if (!detail) return undefined;
  const command = readRecordString(detail, 'command');
  const subtitleTrack = readRecordString(detail, 'subtitleTrack');
  const audioTrack = readRecordString(detail, 'audioTrack');

  const rate = readRecordNumber(detail, 'rate');
  return {
    ...(command !== undefined ? { command } : {}),
    ...(subtitleTrack !== undefined ? { subtitleTrack } : {}),
    ...(audioTrack !== undefined ? { audioTrack } : {}),
    ...(rate !== undefined ? { rate } : {}),
  };
}

export function readClosestDataAttr(target: EventTarget | null, selector: string, attrKey: string): string | undefined {
  if (!isObjectLike(target)) return undefined;
  const closestFn: unknown = Reflect.get(target, 'closest');
  if (typeof closestFn !== 'function') return undefined;
  const btn: unknown = Reflect.apply(closestFn, target, [selector]);

  if (!isObjectLike(btn)) return undefined;
  const dataset: unknown = Reflect.get(btn, 'dataset');
  const val: unknown = isObjectLike(dataset) ? Reflect.get(dataset, attrKey) : undefined;
  return typeof val === 'string' ? val : undefined;
}

export function bindFilterAndWindowEvents(opts: {
  browseFilters: HTMLElement | null;
  browseScale?: HTMLElement | null | undefined;
  comicPicker: HTMLElement | null;
  onSelectCategory: (category: string) => void;
  onSelectScale?: ((scale: number) => void) | undefined;
  onSelectComic: (comicId: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onPageHide: () => void;
  router: ClientRouter;
  renderState: () => void;
}): void {
  opts.browseFilters?.addEventListener('click', (e) => {
    const cat = readClosestDataAttr(e.target, 'button[data-category]', 'category');
    if (cat) opts.onSelectCategory(cat);
  });
  opts.browseScale?.addEventListener('click', (e) => {
    const n = Number(readClosestDataAttr(e.target, 'button[data-scale]', 'scale'));
    if (Number.isFinite(n) && n >= 0) opts.onSelectScale?.(n);
  });
  opts.comicPicker?.addEventListener('click', (e) => {
    const comic = readClosestDataAttr(e.target, 'button[data-comic]', 'comic');
    if (comic) opts.onSelectComic(comic);
  });

  window.addEventListener('keydown', opts.onKeyDown);
  window.addEventListener('pagehide', opts.onPageHide);
  window.addEventListener('pageshow', () => { opts.router.resolveCurrent(); opts.renderState(); });
}

export function bindEpisodeAndLiveEvents(opts: {
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  playItem: (item: WorkbenchSampleItem, source?: PlayItemSource) => Promise<void>;
}): void {
  document.addEventListener('sbc-select-episode', async (e) => {
    const detail = getEventDetailRecord(e);
    const rawItem = detail?.['item'];
    const targetId = isObjectLike(rawItem) ? readRecordString(rawItem, 'id') : undefined;
    const match = opts.getActiveItems().find((entry) => entry.id === targetId);
    if (!match) return;

    const ep = detail?.['episode'];
    const epId = isObjectLike(ep) ? readRecordString(ep, 'id') : undefined;
    const epUrl = isObjectLike(ep) ? readRecordString(ep, 'streamUrl') : undefined;

    if (isObjectLike(ep) && epId && epUrl) {
      await opts.playItem({
        ...match, id: epId, title: `${match.title} — ${readRecordString(ep, 'title') || epId}`, streamUrl: epUrl,
        streamFormat: normalizeStreamFormat(Reflect.get(ep, 'streamFormat') || match.streamFormat),
        durationSec: readRecordNumber(ep, 'durationSec') ?? match.durationSec,
      }, 'details-episode');
      return;
    }
    await opts.playItem(match, 'details-episode');
  });

  document.addEventListener('sbc-livetv-action', async (e) => {
    const detail = getEventDetailRecord(e);
    const streamUrl = readRecordString(detail, 'streamUrl');
    if (readRecordString(detail, 'action') !== 'tune' || !streamUrl) return;
    await opts.playItem({
      id: readRecordString(detail, 'channelId') || 'live-iptv',
      title: readRecordString(detail, 'name') || 'Live IPTV Channel',
      kind: 'LIVE IPTV', category: 'live', rating: 'NR', year: 2026, durationSec: 0, durationLabel: 'LIVE',
      isLive: true, streamUrl, streamFormat: 'hls',
      synopsis: 'Live 24/7 public IPTV HLS broadcast stream played natively via OpenClient Shaka Player.',
    }, 'live-tv');
  });
}
