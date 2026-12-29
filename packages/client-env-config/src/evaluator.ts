import { chooseClientEnvConfig, getClientEnvForUrl } from './resolver.ts';
import type {
  ChooseClientEnvConfigOptions,
  ClientEnvId,
  OpenClientEnvConfig,
  ResolvedClientEnvConfig,
  RuntimeEnvSignals,
} from './types.ts';

/** Bound dynamic runtime evaluator returning full config or provider-specific config slices on demand. */
export interface ClientEnvEvaluator {
  readonly evaluate: (signals?: RuntimeEnvSignals) => ResolvedClientEnvConfig<OpenClientEnvConfig>;
  readonly getClientEnv: (href?: string | null) => ClientEnvId;
  readonly getBackendProviderConfig: (
    flavor: 'jellyfin' | 'ott',
    signals?: RuntimeEnvSignals,
  ) => OpenClientEnvConfig['providers']['jellyfin'] | OpenClientEnvConfig['providers']['ott'];
}

/** Creates a reusable runtime evaluator bound to custom maps and provider config tables. */
export const createClientEnvEvaluator = (
  baseOptions: ChooseClientEnvConfigOptions<OpenClientEnvConfig> = {},
): ClientEnvEvaluator => {
  return Object.freeze({
    evaluate: (signals?: RuntimeEnvSignals) =>
      chooseClientEnvConfig({ ...baseOptions, signals: { ...baseOptions.signals, ...signals } }),
    getClientEnv: (href?: string | null) =>
      getClientEnvForUrl(baseOptions.urlToClientEnvMap, {
        ...(href !== undefined ? { href } : {}),
        ...(baseOptions.onWarning ? { onWarning: baseOptions.onWarning } : {}),
      }),
    getBackendProviderConfig: (flavor: 'jellyfin' | 'ott', signals?: RuntimeEnvSignals) => {
      const resolved = chooseClientEnvConfig({ ...baseOptions, signals: { ...baseOptions.signals, ...signals } });
      return flavor === 'ott' ? resolved.config.providers.ott : resolved.config.providers.jellyfin;
    },
  });
};
