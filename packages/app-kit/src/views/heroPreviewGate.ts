import { canPlayAmbientPreview, detectRuntimeAmbientPreviewGate } from '@openwebclient/ui-kit';

/** Capability and accessibility inputs governing gated muted hero video preview playback. */
export interface HeroPreviewGateInput {
  readonly clientClass?: string;
  readonly isAnOldDevice?: boolean;
  readonly prefersReducedMotion?: boolean;
  readonly lowMemoryMode?: boolean;
  readonly saveData?: boolean;
}

/** Runtime device/flag context for evaluating ambient hero video preview playback. */
export interface RuntimeHeroPreviewContext {
  readonly clientClass?: string;
  readonly isAnOldDevice?: boolean;
  readonly lowMemoryMode?: boolean;
  readonly featureFlags?: { getAll?(): Record<string, unknown> } | null;
}

/** Returns true only when muted hero preview video is safe for device, memory, bandwidth, and motion preferences. */
export const canAutoplayHeroPreview = (input: HeroPreviewGateInput): boolean => {
  const lowMem = input.lowMemoryMode || input.isAnOldDevice ? true : undefined;
  return input.clientClass !== 'console' && canPlayAmbientPreview({
    ...(input.clientClass !== undefined ? { clientClass: input.clientClass } : {}),
    ...(input.prefersReducedMotion !== undefined ? { reducedMotion: input.prefersReducedMotion } : {}),
    ...(lowMem !== undefined ? { lowMemoryMode: lowMem } : {}),
    ...(input.saveData !== undefined ? { saveData: input.saveData } : {}),
  });
};

/** Evaluates runtime browser/device signals to determine whether muted hero preview autoplay is allowed. */
export const isRuntimeHeroPreviewAllowed = (ctx: RuntimeHeroPreviewContext): boolean => {
  const mem: unknown = typeof navigator !== 'undefined' ? Reflect.get(navigator, 'deviceMemory') : undefined;
  const flagLowMem = Boolean(ctx.featureFlags?.getAll?.()['lowMemoryMode']);
  const lowMem = Boolean(ctx.isAnOldDevice || ctx.lowMemoryMode || flagLowMem || (typeof mem === 'number' && mem <= 2));
  const gate = detectRuntimeAmbientPreviewGate({
    ...(ctx.clientClass !== undefined ? { clientClass: ctx.clientClass } : {}),
    ...(lowMem ? { lowMemoryMode: true } : {}),
  });
  return ctx.clientClass !== 'console' && canPlayAmbientPreview(gate);
};
