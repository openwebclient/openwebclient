import { getEventDetailRecord, isObjectLike, readRecordNumber, readRecordString } from '#src/index.js';
import type { WorkbenchPlayerActionDetail } from '../types/player.ts';

/** Parses a `<sbc-video-player>` CustomEvent detail into a typed player action payload. */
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

/** Reads a `data-*` attribute from the closest ancestor matching `selector`. */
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
