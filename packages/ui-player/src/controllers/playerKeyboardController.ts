import { isEditableEventTarget, isKeyboardEventLike, resolveEventOrigin, type DomControlLike } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { PLAYER_KEY, PLAYER_THRESHOLDS } from '../playerProtocol.ts';
import type { PlayerElements } from '../template.ts';
import {
  adjustPlayerVolume,
  getPlayerControlRow,
  handlePlayerShortcutKey,
  seekPlayerBy,
} from './keyboardShortcuts.ts';
import { createPlayerHudController } from './playerHudController.ts';

/** Binds unified Desktop keyboard shortcuts, Smart TV LRUD focus navigation, and HUD auto-hide. */
export const bindPlayerKeyboardAndHud = (host: VideoPlayerHostLike, els: PlayerElements): () => void => {
  const hud = createPlayerHudController(host, els);
  const docTarget = typeof document !== 'undefined' ? document : null;

  const handleArrowKey = (key: string, target: DomControlLike | null): void => {
    const controls = getPlayerControlRow(els);
    const ctrlIdx = target ? controls.findIndex((c) => Object.is(c, target)) : -1;

    if (target && Object.is(target, els.scrubber)) {
      if (key === PLAYER_KEY.ARROW_LEFT) seekPlayerBy(host, els, hud.showToast, -PLAYER_THRESHOLDS.SEEK_STEP_SCRUBBER_SEC);
      else if (key === PLAYER_KEY.ARROW_RIGHT) seekPlayerBy(host, els, hud.showToast, PLAYER_THRESHOLDS.SEEK_STEP_SCRUBBER_SEC);
      else if (key === PLAYER_KEY.ARROW_DOWN) (controls[0] ?? els.btnPlay).focus?.();
      else els.btnToggleUrl?.focus?.();
      return;
    }

    if (ctrlIdx >= 0) {
      if (key === PLAYER_KEY.ARROW_LEFT && ctrlIdx > 0) controls[ctrlIdx - 1]?.focus?.();
      else if (key === PLAYER_KEY.ARROW_RIGHT && ctrlIdx < controls.length - 1) controls[ctrlIdx + 1]?.focus?.();
      else if (key === PLAYER_KEY.ARROW_UP) els.scrubber.focus?.();
      return;
    }

    if (key === PLAYER_KEY.ARROW_LEFT) seekPlayerBy(host, els, hud.showToast, -PLAYER_THRESHOLDS.SEEK_STEP_STAGE_SEC);
    else if (key === PLAYER_KEY.ARROW_RIGHT) seekPlayerBy(host, els, hud.showToast, PLAYER_THRESHOLDS.SEEK_STEP_STAGE_SEC);
    else if (key === PLAYER_KEY.ARROW_UP) adjustPlayerVolume(els, hud.showToast, PLAYER_THRESHOLDS.VOLUME_STEP);
    else adjustPlayerVolume(els, hud.showToast, -PLAYER_THRESHOLDS.VOLUME_STEP);
  };

  const handleKeyDown = (e: Event): void => {
    if (!isKeyboardEventLike(e)) return;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditableEventTarget(e)) return;

    const target = resolveEventOrigin(e);
    const tag = target?.tagName?.toUpperCase() ?? '';
    const fromDoc = docTarget !== null && e.currentTarget === docTarget;
    if (fromDoc) {
      if (target && els.stage.contains?.(target)) return;
      if (target && target !== docTarget.body && target !== docTarget.documentElement) return;
    }

    hud.wakeHud();
    if (tag === 'SELECT' && (
      e.key === PLAYER_KEY.ARROW_UP
      || e.key === PLAYER_KEY.ARROW_DOWN
      || e.key === PLAYER_KEY.ENTER
      || e.key === PLAYER_KEY.SPACE
    )) {
      e.stopPropagation?.();
      return;
    }

    if (handlePlayerShortcutKey(host, els, hud.showToast, e.key, tag, target)) {
      e.preventDefault?.();
      e.stopPropagation?.();
      return;
    }

    if (
      e.key === PLAYER_KEY.ARROW_LEFT
      || e.key === PLAYER_KEY.ARROW_RIGHT
      || e.key === PLAYER_KEY.ARROW_UP
      || e.key === PLAYER_KEY.ARROW_DOWN
    ) {
      e.preventDefault?.();
      e.stopPropagation?.();
      handleArrowKey(e.key, target);
    }
  };

  els.stage.addEventListener('keydown', handleKeyDown);
  els.stage.addEventListener('mousemove', hud.wakeHud);
  els.stage.addEventListener('pointermove', hud.wakeHud);
  els.stage.addEventListener('focusin', hud.wakeHud);

  docTarget?.addEventListener?.('keydown', handleKeyDown);
  docTarget?.addEventListener?.('fullscreenchange', hud.onFsChange);
  docTarget?.addEventListener?.('webkitfullscreenchange', hud.onFsChange);

  return () => {
    hud.destroy();
    els.stage.removeEventListener('keydown', handleKeyDown);
    els.stage.removeEventListener('mousemove', hud.wakeHud);
    els.stage.removeEventListener('pointermove', hud.wakeHud);
    els.stage.removeEventListener('focusin', hud.wakeHud);

    docTarget?.removeEventListener?.('keydown', handleKeyDown);
    docTarget?.removeEventListener?.('fullscreenchange', hud.onFsChange);
    docTarget?.removeEventListener?.('webkitfullscreenchange', hud.onFsChange);
  };
};
