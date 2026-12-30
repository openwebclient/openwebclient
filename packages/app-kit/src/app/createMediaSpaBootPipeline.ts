import { createSpaBootPipeline, type SpaBootPipeline, type SpaBootPipelineOptions } from '@build-once-spa/app-boot';
import { createMediaBootPreset } from './createMediaBootPreset.ts';
import type {
  MediaBootPresetMounted,
  MediaBootPresetOptions,
  MediaBootPresetServices,
} from './types.ts';

/** Configuration options for single-call `createMediaSpaBootPipeline`. */
export interface MediaSpaBootPipelineOptions<TEnv = undefined, TCtx = unknown>
  extends MediaBootPresetOptions<TEnv, TCtx>,
    Pick<
      SpaBootPipelineOptions<TEnv, undefined, MediaBootPresetServices, MediaBootPresetMounted<TCtx>>,
      'env' | 'start' | 'dispose' | 'onPhase' | 'pageHideTarget' | 'now'
    > {}

/**
 * Single-call Tier 2 OpenClient media SPA boot pipeline combining
 * `createMediaBootPreset` and `createSpaBootPipeline`.
 */
export const createMediaSpaBootPipeline = <TEnv = undefined, TCtx = unknown>(
  options: MediaSpaBootPipelineOptions<TEnv, TCtx>,
): SpaBootPipeline<TEnv, undefined, MediaBootPresetServices, MediaBootPresetMounted<TCtx>> => {
  const { env, start, dispose, onPhase, pageHideTarget, now, ...presetOptions } = options;
  const preset = createMediaBootPreset<TEnv, TCtx>(presetOptions);

  return createSpaBootPipeline<TEnv, undefined, MediaBootPresetServices, MediaBootPresetMounted<TCtx>>({
    env,
    ...preset,
    start,
    dispose,
    onPhase,
    pageHideTarget,
    now,
  });
};
