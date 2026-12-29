import type { PlayerViewState, SkipUiState } from '../constants.ts';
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
    const kind = active ? classifySkipSegment(active) : 'segment';
    btnSkip.style.display = active ? 'inline-block' : 'none';
    btnSkip.textContent = active ? prompt : 'Skip';
    btnSkip.setAttribute?.('data-segment-type', kind);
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
    const mode = skipUi?.skipMode ?? 'manual';
    btnMode.textContent = mode === 'auto' ? 'Skip: Auto' : 'Skip: Manual';
    btnMode.setAttribute?.('aria-pressed', String(mode === 'auto'));
  }

  const status = els.skipStatus;
  if (status) status.textContent = skipUi?.statusText ?? '';
};
