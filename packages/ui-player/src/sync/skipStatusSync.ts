import type { PlayerViewState, SkipUiState } from '../constants.ts';
import { PLAYER_SKIP_MODE, SKIP_SEGMENT_KIND } from '../playerEnums.ts';
import { PLAYER_DATA_ATTR } from '../playerProtocol.ts';
import type { PlayerElements } from './playerElements.ts';
import { classifySkipSegment, formatSkipPrompt } from './skipSegments.ts';

/**
 * Synchronizes the skip action, undo affordance, auto-skip mode control, and polite live region.
 * Missing optional HUD nodes are tolerated so partial test shells keep working.
 */
export const syncSkipControls = (
  els: PlayerElements,
  state: PlayerViewState,
  skipUi?: SkipUiState,
): void => {
  const active = state.activeSkipSegment ?? null;
  const btnSkip = els.btnSkip;
  if (btnSkip) {
    const prompt = active ? formatSkipPrompt(active) : 'Skip';
    const kind = active ? classifySkipSegment(active) : SKIP_SEGMENT_KIND.SEGMENT;
    btnSkip.style.display = active ? 'inline-block' : 'none';
    btnSkip.textContent = active ? prompt : 'Skip';
    btnSkip.setAttribute?.(PLAYER_DATA_ATTR.SEGMENT_TYPE, kind);
  }

  const btnUndo = els.btnUndoSkip;
  if (btnUndo) {
    const canUndo = Boolean(skipUi?.canUndo);
    btnUndo.style.display = canUndo ? 'inline-block' : 'none';
    btnUndo.disabled = !canUndo;
    btnUndo.setAttribute?.('aria-label', canUndo ? 'Undo skip' : 'No skip to undo');
  }

  const btnMode = els.btnSkipMode;
  if (btnMode) {
    const mode = skipUi?.skipMode ?? PLAYER_SKIP_MODE.MANUAL;
    btnMode.textContent = mode === PLAYER_SKIP_MODE.AUTO ? 'Skip: Auto' : 'Skip: Manual';
    btnMode.setAttribute?.('aria-pressed', String(mode === PLAYER_SKIP_MODE.AUTO));
  }

  const status = els.skipStatus;
  if (status) status.textContent = skipUi?.statusText ?? '';
};
