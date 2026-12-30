import { detectReducedMotion, detectSaveData } from './platform/index.ts';

/** Capability and user-preference flags gating ambient muted video previews. */
export interface AmbientPreviewGateInput {
  readonly reducedMotion?: boolean;
  readonly lowMemoryMode?: boolean;
  readonly saveData?: boolean;
  readonly clientClass?: string;
  readonly targetId?: string;
  readonly maxMemoryMb?: number;
}

const LOW_RAM_TV_CLASSES = new Set(['smart-tv', 'tv']);

/**
 * Pure policy gate determining whether ambient muted hero/card video previews may mount.
 * Returns `false` when reduced motion, low-memory mode, Data Saver, or a low-RAM TV profile is active.
 */
export const canPlayAmbientPreview = (input: AmbientPreviewGateInput = {}): boolean => {
  if (input.reducedMotion === true) return false;
  if (input.lowMemoryMode === true) return false;
  if (input.saveData === true) return false;
  if (typeof input.maxMemoryMb === 'number' && Number.isFinite(input.maxMemoryMb) && input.maxMemoryMb <= 1024) {
    return false;
  }

  const cls = (input.clientClass ?? '').trim().toLowerCase();
  if (LOW_RAM_TV_CLASSES.has(cls) && input.lowMemoryMode !== false) return false;

  return true;
};

/** Detects browser `prefers-reduced-motion` and `navigator.connection.saveData`, merged with explicit overrides. */
export const detectRuntimeAmbientPreviewGate = (
  overrides: AmbientPreviewGateInput = {},
): AmbientPreviewGateInput => {
  const reducedMotion = overrides.reducedMotion ?? detectReducedMotion();
  const saveData = overrides.saveData ?? detectSaveData();

  return Object.freeze({
    reducedMotion,
    saveData,
    ...(overrides.lowMemoryMode !== undefined ? { lowMemoryMode: overrides.lowMemoryMode } : {}),
    ...(overrides.clientClass !== undefined ? { clientClass: overrides.clientClass } : {}),
    ...(overrides.targetId !== undefined ? { targetId: overrides.targetId } : {}),
    ...(overrides.maxMemoryMb !== undefined ? { maxMemoryMb: overrides.maxMemoryMb } : {}),
  });
};

interface AmbientVideoNode {
  pause?: () => void;
  removeAttribute?: (name: string) => void;
  load?: () => void;
  remove?: () => void;
  src?: string;
}

const isAmbientVideoNode = (node: unknown): node is AmbientVideoNode =>
  typeof node === 'object' && node !== null;

/**
 * Deterministically pauses, strips `src`, flushes media buffers via `load()`, and removes
 * matching `<video>` nodes so ambient previews leak zero decoders or memory.
 */
export const teardownAmbientVideo = (
  root: { querySelectorAll?: (selector: string) => Iterable<unknown> } | null | undefined,
  selector = 'video',
): number => {
  if (!root || typeof root.querySelectorAll !== 'function') return 0;

  let tornDown = 0;

  for (const node of root.querySelectorAll(selector)) {
    if (!isAmbientVideoNode(node)) continue;
    node.pause?.();
    node.removeAttribute?.('src');
    if ('src' in node) node.src = '';

    node.load?.();
    node.remove?.();
    tornDown += 1;
  }

  return tornDown;
};
