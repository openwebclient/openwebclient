import { readClosestDataAttr as sharedReadClosestDataAttr } from '@openwebclient/app-kit/catalog';
import { parsePlayerActionDetail as sharedParsePlayerActionDetail } from '@openwebclient/app-kit/player';
import type { WorkbenchPlayerActionDetail } from '../types/player.ts';

/** Parses a `<sbc-video-player>` CustomEvent detail into a typed player action payload. */
export const parsePlayerActionDetail = (ev: Event): WorkbenchPlayerActionDetail | undefined => {
  return sharedParsePlayerActionDetail(ev);
};

/** Reads a `data-*` attribute from the closest ancestor matching `selector`. */
export const readClosestDataAttr = (target: EventTarget | null, selector: string, attrKey: string): string | undefined => {
  return sharedReadClosestDataAttr(target, selector, attrKey);
};
