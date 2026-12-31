import { isPlayerCommand } from '@openwebclient/data-types/player';
import { getEventDetailRecord, readRecordNumber, readRecordString } from '@openwebclient/ui-kit';
import type { PlayerActionDetail } from './types/index.ts';

/** Parses a `<sbc-video-player>` CustomEvent detail into a typed player action payload. */
export const parsePlayerActionDetail = (ev: Event): PlayerActionDetail | undefined => {
  const detail = getEventDetailRecord(ev);
  if (!detail) return undefined;

  const rawCommand = readRecordString(detail, 'command');
  const command = isPlayerCommand(rawCommand) ? rawCommand : undefined;
  const subtitleTrack = readRecordString(detail, 'subtitleTrack');
  const audioTrack = readRecordString(detail, 'audioTrack');
  const rate = readRecordNumber(detail, 'rate');

  return {
    ...(command !== undefined ? { command } : {}),
    ...(subtitleTrack !== undefined ? { subtitleTrack } : {}),
    ...(audioTrack !== undefined ? { audioTrack } : {}),
    ...(rate !== undefined ? { rate } : {}),
  };
};
