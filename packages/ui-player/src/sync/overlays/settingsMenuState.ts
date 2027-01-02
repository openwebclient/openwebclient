import { PLAYER_DATA_ATTR } from '../../playerProtocol.ts';
import type { PlayerElements } from '../playerElements.ts';

/** Minimal element handles needed to inspect or close the player settings popover. */
export type SettingsMenuElements = Partial<Pick<PlayerElements, 'settingsMenu' | 'btnSettings' | 'stage'>>;

/** Returns whether the player settings popover is currently open. */
export const isSettingsMenuOpen = (els: SettingsMenuElements): boolean => {
  const attrOpen = els.stage?.getAttribute?.(PLAYER_DATA_ATTR.SETTINGS_OPEN);
  if (attrOpen === 'true') return true;
  if (attrOpen === 'false') return false;
  return els.settingsMenu ? els.settingsMenu.hidden === false && els.btnSettings?.getAttribute?.('aria-expanded') === 'true' : false;
};

/** Closes the player settings popover and resets its ARIA and stage data attributes. */
export const closeSettingsMenu = (els: SettingsMenuElements): boolean => {
  const wasOpen = isSettingsMenuOpen(els);
  if (els.settingsMenu) els.settingsMenu.hidden = true;
  els.btnSettings?.setAttribute?.('aria-expanded', 'false');
  els.stage?.setAttribute?.(PLAYER_DATA_ATTR.SETTINGS_OPEN, 'false');
  return wasOpen;
};
