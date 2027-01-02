import { AUTH_FLOW_FIELD_TYPE, type AuthFlowPlugin, type AuthFlowStepField } from '@openwebclient/data-types/account';
import { CONNECTION_LABEL_KEY, resolveConnectionCopy, type ConnectionCopyTranslator, type ConnectionLabelKey } from './connectionCopy.ts';
import { BACKEND_CONNECTION_PLUGIN_ID, BACKEND_CONNECTION_PROVIDER, BACKEND_CONNECTION_STEP_ID, BACKEND_DI_LAYER, JELLYFIN_AUTH_METHOD, isBackendDiLayer, type BackendDiLayer } from './enums.ts';
import type { BackendConnectionFlowOptions, BackendConnectionProviderSpec, BackendConnectionSession } from './types.ts';

interface FlowState {
  layer: BackendDiLayer;
  providerId: string;
  serverUrl: string;
  serverName: string;
  authMethods: ReadonlyArray<string>;
  session: BackendConnectionSession | null;
}

const buildDefaultProviders = (t?: ConnectionCopyTranslator): ReadonlyArray<BackendConnectionProviderSpec> => [
  { id: BACKEND_CONNECTION_PROVIDER.JELLYFIN, label: resolveConnectionCopy(CONNECTION_LABEL_KEY.PROVIDER_JELLYFIN, t), layer: BACKEND_DI_LAYER.SELF_HOSTED, requiresEndpoint: true, requiresAuth: true, authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD, JELLYFIN_AUTH_METHOD.QUICK_CONNECT] },
  { id: BACKEND_CONNECTION_PROVIDER.OPENCLIENT_OTT, label: resolveConnectionCopy(CONNECTION_LABEL_KEY.PROVIDER_OPENCLIENT_OTT, t), layer: BACKEND_DI_LAYER.HTTPS_OTT, requiresEndpoint: true, requiresAuth: false },
  { id: BACKEND_CONNECTION_PROVIDER.LOCAL_MOCK, label: resolveConnectionCopy(CONNECTION_LABEL_KEY.PROVIDER_LOCAL_MOCK, t), layer: BACKEND_DI_LAYER.LOCAL_MOCK, requiresEndpoint: false, requiresAuth: false },
];

const buildLayerOptions = (t?: ConnectionCopyTranslator) => [
  { value: BACKEND_DI_LAYER.SELF_HOSTED, label: resolveConnectionCopy(CONNECTION_LABEL_KEY.LAYER_SELF_HOSTED, t) },
  { value: BACKEND_DI_LAYER.HTTPS_OTT, label: resolveConnectionCopy(CONNECTION_LABEL_KEY.LAYER_HTTPS_OTT, t) },
  { value: BACKEND_DI_LAYER.LOCAL_MOCK, label: resolveConnectionCopy(CONNECTION_LABEL_KEY.LAYER_LOCAL_MOCK, t) },
];

const STATES = new WeakMap<object, FlowState>();

const getState = (ctx: Record<string, unknown>, layer: BackendDiLayer, serverUrl: string): FlowState => {
  let state = STATES.get(ctx);
  if (!state) {
    state = { layer, providerId: '', serverUrl, serverName: '', authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD], session: null };
    STATES.set(ctx, state);
  }
  return state;
};

/** Creates a 4-step DI-first `AuthFlowPlugin` for backend layer, provider, server probe, and login. */
export const createBackendConnectionFlowPlugin = (options: BackendConnectionFlowOptions): AuthFlowPlugin => {
  const c = (key: ConnectionLabelKey): string => resolveConnectionCopy(key, options.t);
  const providers = options.providers && options.providers.length > 0 ? options.providers : buildDefaultProviders(options.t);
  const layerOptions = buildLayerOptions(options.t);
  const defaultLayer = options.defaultLayer ?? BACKEND_DI_LAYER.SELF_HOSTED;
  const defaultUrl = options.defaultServerUrl ?? '';

  const forLayer = (layer: BackendDiLayer): ReadonlyArray<BackendConnectionProviderSpec> => providers.filter((p) => p.layer === layer);
  const pickProvider = (s: FlowState): BackendConnectionProviderSpec | undefined => providers.find((p) => p.id === s.providerId) ?? forLayer(s.layer)[0];

  return {
    id: BACKEND_CONNECTION_PLUGIN_ID,
    title: c(CONNECTION_LABEL_KEY.FLOW_TITLE),
    initialContext: (): Record<string, unknown> => { const ctx: Record<string, unknown> = {}; getState(ctx, defaultLayer, defaultUrl); return ctx; },
    steps: [
      {
        id: BACKEND_CONNECTION_STEP_ID.LAYER, title: c(CONNECTION_LABEL_KEY.STEP_LAYER_TITLE), primaryActionLabel: c(CONNECTION_LABEL_KEY.CTA_CONTINUE),
        subtitle: c(CONNECTION_LABEL_KEY.STEP_LAYER_SUBTITLE),
        fields: () => [{ name: 'layer', label: c(CONNECTION_LABEL_KEY.STEP_LAYER_FIELD_LABEL), type: AUTH_FLOW_FIELD_TYPE.SELECT, value: defaultLayer, options: layerOptions }],
        validateAndAdvance: (values, ctx) => {
          const layer = values['layer'];
          if (!isBackendDiLayer(layer)) return { ok: false, error: c(CONNECTION_LABEL_KEY.STEP_LAYER_ERROR) };

          const s = getState(ctx, defaultLayer, defaultUrl);
          const matching = forLayer(layer);
          s.layer = layer;
          s.providerId = matching[0]?.id ?? layer;

          s.serverUrl = matching[0]?.defaultUrl ?? defaultUrl;
          s.serverName = layer === BACKEND_DI_LAYER.LOCAL_MOCK ? c(CONNECTION_LABEL_KEY.PROVIDER_LOCAL_MOCK) : '';
          s.session = null;
          return { ok: true };
        },
      },
      {
        id: BACKEND_CONNECTION_STEP_ID.PROVIDER, title: c(CONNECTION_LABEL_KEY.STEP_PROVIDER_TITLE), primaryActionLabel: c(CONNECTION_LABEL_KEY.CTA_CONTINUE),
        shouldSkip: (ctx) => { const s = getState(ctx, defaultLayer, defaultUrl); return s.layer === BACKEND_DI_LAYER.LOCAL_MOCK || forLayer(s.layer).length <= 1; },
        fields: (ctx) => {
          const s = getState(ctx, defaultLayer, defaultUrl);
          const list = forLayer(s.layer);
          return [{ name: 'providerId', label: c(CONNECTION_LABEL_KEY.STEP_PROVIDER_FIELD_LABEL), type: AUTH_FLOW_FIELD_TYPE.SELECT, value: s.providerId || list[0]?.id || '', options: list.map((p) => ({ value: p.id, label: p.label })) }];
        },
        validateAndAdvance: (values, ctx) => {
          const s = getState(ctx, defaultLayer, defaultUrl);
          const chosen = forLayer(s.layer).find((p) => p.id === values['providerId']);
          if (!chosen) return { ok: false, error: c(CONNECTION_LABEL_KEY.STEP_PROVIDER_ERROR) };
          s.providerId = chosen.id;
          s.serverUrl = chosen.defaultUrl ?? s.serverUrl;
          return { ok: true };
        },
      },
      {
        id: BACKEND_CONNECTION_STEP_ID.SERVER, title: c(CONNECTION_LABEL_KEY.STEP_SERVER_TITLE), primaryActionLabel: c(CONNECTION_LABEL_KEY.STEP_SERVER_CTA),
        shouldSkip: (ctx) => { const s = getState(ctx, defaultLayer, defaultUrl); return s.layer === BACKEND_DI_LAYER.LOCAL_MOCK || pickProvider(s)?.requiresEndpoint === false; },
        fields: (ctx) => {
          const s = getState(ctx, defaultLayer, defaultUrl);
          const provider = pickProvider(s);
          const urlField: AuthFlowStepField = { name: 'serverUrl', label: c(CONNECTION_LABEL_KEY.STEP_SERVER_FIELD_LABEL), type: AUTH_FLOW_FIELD_TYPE.URL, placeholder: c(CONNECTION_LABEL_KEY.STEP_SERVER_PLACEHOLDER), value: s.serverUrl, required: true };
          return provider ? [{ name: 'providerLabel', label: c(CONNECTION_LABEL_KEY.STEP_PROVIDER_FIELD_LABEL), type: AUTH_FLOW_FIELD_TYPE.READONLY, value: provider.label }, urlField] : [urlField];
        },
        validateAndAdvance: async (values, ctx) => {
          const url = (values['serverUrl'] ?? '').trim();
          if (!url) return { ok: false, error: c(CONNECTION_LABEL_KEY.STEP_SERVER_ERROR) };
          const s = getState(ctx, defaultLayer, defaultUrl);
          const p = pickProvider(s);
          const probed = p?.probe ? await p.probe(url) : { ok: true as const, serverName: url };
          if (!probed.ok) return { ok: false, error: probed.error };

          s.serverUrl = url;
          s.serverName = probed.serverName;
          s.authMethods = probed.authMethods?.length ? probed.authMethods : (p?.authMethods ?? [JELLYFIN_AUTH_METHOD.PASSWORD]);
          return { ok: true };
        },
      },
      {
        id: BACKEND_CONNECTION_STEP_ID.AUTHENTICATE, title: c(CONNECTION_LABEL_KEY.STEP_AUTH_TITLE), primaryActionLabel: c(CONNECTION_LABEL_KEY.STEP_AUTH_CTA),
        shouldSkip: (ctx) => { const s = getState(ctx, defaultLayer, defaultUrl); return s.layer === BACKEND_DI_LAYER.LOCAL_MOCK || !pickProvider(s)?.requiresAuth; },
        fields: (ctx): ReadonlyArray<AuthFlowStepField> => {
          const s = getState(ctx, defaultLayer, defaultUrl);
          const methodField: ReadonlyArray<AuthFlowStepField> = s.authMethods.length > 1
            ? [{ name: 'authMethod', label: c(CONNECTION_LABEL_KEY.STEP_AUTH_METHOD_LABEL), type: AUTH_FLOW_FIELD_TYPE.SELECT, value: s.authMethods[0] ?? JELLYFIN_AUTH_METHOD.PASSWORD, options: s.authMethods.map((m) => ({ value: m, label: m === JELLYFIN_AUTH_METHOD.QUICK_CONNECT ? c(CONNECTION_LABEL_KEY.STEP_AUTH_METHOD_QUICK_CONNECT) : c(CONNECTION_LABEL_KEY.STEP_AUTH_METHOD_PASSWORD) })) }]
            : [];
          return [...methodField, { name: 'username', label: c(CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_LABEL), type: AUTH_FLOW_FIELD_TYPE.TEXT, placeholder: c(CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_PLACEHOLDER) }, { name: 'password', label: c(CONNECTION_LABEL_KEY.STEP_AUTH_PASSWORD_LABEL), type: AUTH_FLOW_FIELD_TYPE.PASSWORD, placeholder: c(CONNECTION_LABEL_KEY.STEP_AUTH_PASSWORD_PLACEHOLDER) }];
        },
        validateAndAdvance: async (values, ctx) => {
          const s = getState(ctx, defaultLayer, defaultUrl);
          const p = pickProvider(s);
          const authMethod = (values['authMethod'] ?? s.authMethods[0] ?? JELLYFIN_AUTH_METHOD.PASSWORD).trim();
          const username = (values['username'] ?? '').trim();
          if (authMethod !== JELLYFIN_AUTH_METHOD.QUICK_CONNECT && !username) return { ok: false, error: c(CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_ERROR) };
          if (!p?.authenticate) return { ok: true };

          const res = await p.authenticate({ serverUrl: s.serverUrl, authMethod, username, password: values['password'] ?? '' });
          if (!res.ok) return { ok: false, error: res.error };
          s.session = res.session;
          return { ok: true };
        },
      },
    ],
    onComplete: async (ctx) => {
      const s = getState(ctx, defaultLayer, defaultUrl);
      await options.onComplete({ layer: s.layer, providerId: s.providerId, serverUrl: s.serverUrl, serverName: s.serverName, session: s.session });
    },
  };
};
