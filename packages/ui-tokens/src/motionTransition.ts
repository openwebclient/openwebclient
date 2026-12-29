import type { MotionMode, MotionTargetLike } from './motion.ts';

/** Structural `ViewTransition` handle returned by `document.startViewTransition`. */
export interface ViewTransitionLike {
  readonly finished?: Promise<unknown>;
  skipTransition?: () => void;
}

/** Structural `Document` contract accepted by `startBoundedViewTransition`. */
export interface ViewTransitionDocumentLike {
  readonly documentElement?: MotionTargetLike | null;
  startViewTransition?: (update: () => void | Promise<void>) => ViewTransitionLike;
}

/** Options controlling bounded progressive View Transitions. */
export interface BoundedViewTransitionOptions {
  readonly document?: ViewTransitionDocumentLike | null;
  readonly motionMode?: MotionMode;
  readonly timeoutMs?: number;
}

const normalizeMode = (raw: unknown): MotionMode | null =>
  raw === 'full' || raw === 'reduced' || raw === 'off' ? raw : null;

/**
 * Runs a DOM mutation inside `document.startViewTransition` when supported and motion is `'full'`,
 * bounded by `timeoutMs` so constrained Smart TVs never stall on hung transitions.
 * Returns `true` when `startViewTransition` ran, or `false` on direct fallback.
 */
export const startBoundedViewTransition = async (
  update: () => void | Promise<void>,
  options: BoundedViewTransitionOptions = {},
): Promise<boolean> => {
  const doc: ViewTransitionDocumentLike | null =
    options && 'document' in options
      ? (options.document ?? null)
      : (typeof document !== 'undefined' ? document : null);
  const docMode = normalizeMode(doc?.documentElement?.getAttribute?.('data-motion')) ?? 'full';
  const mode = options.motionMode ?? docMode;
  const startFn = doc?.startViewTransition;

  if (mode !== 'full' || typeof startFn !== 'function') {
    await update();
    return false;
  }

  const timeoutMs = typeof options.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : 350;
  let invoked = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  try {
    const transition = startFn.call(doc, () => {
      invoked = true;
      return update();
    });

    const finished = transition?.finished;
    if (finished && typeof finished.then === 'function') {
      await Promise.race([
        finished.catch((err) => Boolean(err)),
        new Promise<void>((resolve) => {
          timer = setTimeout(() => {
            transition.skipTransition?.();
            resolve();
          }, timeoutMs);
        }),
      ]);
    }
    return true;
  } catch (err) {
    if (!invoked) await update();
    return Boolean(err) && false;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
};
