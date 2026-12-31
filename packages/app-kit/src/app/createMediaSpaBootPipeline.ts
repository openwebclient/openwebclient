import { createSpaBootPipeline, type SpaBootPipeline, type SpaBootPipelineOptions } from '@build-once-spa/app-boot';
import type { AppViewId } from '../routing/index.ts';
import { createMediaBootPreset } from './createMediaBootPreset.ts';
import type {
  MediaBootPresetMounted,
  MediaBootPresetOptions,
  MediaBootPresetServices,
} from './types.ts';

/** Configuration options for single-call `createMediaSpaBootPipeline`. */
export interface MediaSpaBootPipelineOptions<TEnv = undefined, TCtx = unknown, TView extends AppViewId = AppViewId>
  extends MediaBootPresetOptions<TEnv, TCtx, TView>,
    Pick<
      SpaBootPipelineOptions<TEnv, undefined, MediaBootPresetServices<TView>, MediaBootPresetMounted<TCtx, TView>>,
      'env' | 'start' | 'dispose' | 'onPhase' | 'pageHideTarget' | 'now'
    > {}

/**
 * Single-call Tier 2 OpenClient media SPA boot pipeline combining
 * `createMediaBootPreset` and `createSpaBootPipeline`.
 */
export const createMediaSpaBootPipeline = <TEnv = undefined, TCtx = unknown, TView extends AppViewId = AppViewId>(
  options: MediaSpaBootPipelineOptions<TEnv, TCtx, TView>,
): SpaBootPipeline<TEnv, undefined, MediaBootPresetServices<TView>, MediaBootPresetMounted<TCtx, TView>> => {
  const { env, start, dispose, onPhase, pageHideTarget, now, ...presetOptions } = options;
  const preset = createMediaBootPreset<TEnv, TCtx, TView>(presetOptions);

  return createSpaBootPipeline<TEnv, undefined, MediaBootPresetServices<TView>, MediaBootPresetMounted<TCtx, TView>>({
    env,
    ...preset,
    start,
    dispose,
    onPhase,
    pageHideTarget,
    now,
  });
};
