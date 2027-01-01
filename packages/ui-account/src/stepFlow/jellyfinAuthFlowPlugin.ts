import { AUTH_FLOW_FIELD_TYPE, type AuthFlowPlugin, type AuthFlowStepField } from '@openwebclient/data-types/account';
import {
  CONNECTION_LABEL_KEY,
  resolveConnectionCopy,
  type ConnectionCopyTranslator,
  type ConnectionLabelKey,
} from './connectionCopy.ts';
import {
  JELLYFIN_AUTH_METHOD,
  JELLYFIN_AUTH_PLUGIN_ID,
  JELLYFIN_AUTH_STEP_ID,
  isJellyfinAuthMethod,
  type JellyfinAuthMethod,
} from './enums.ts';
import type { JellyfinAuthFlowOptions, JellyfinAuthSession } from './types.ts';

interface JellyfinFlowState {
  serverUrl: string;
  serverName: string;
  authMethods: ReadonlyArray<JellyfinAuthMethod>;
  selectedMethod: JellyfinAuthMethod;
  session: JellyfinAuthSession | null;
}

const buildMethodLabels = (t?: ConnectionCopyTranslator): Readonly<Record<JellyfinAuthMethod, string>> => ({
  [JELLYFIN_AUTH_METHOD.PASSWORD]: resolveConnectionCopy(CONNECTION_LABEL_KEY.STEP_AUTH_METHOD_PASSWORD, t),
  [JELLYFIN_AUTH_METHOD.QUICK_CONNECT]: resolveConnectionCopy(CONNECTION_LABEL_KEY.STEP_AUTH_METHOD_QUICK_CONNECT, t),
});

const FLOW_STATES = new WeakMap<object, JellyfinFlowState>();

const readFlowState = (ctx: Record<string, unknown>): JellyfinFlowState => {
  let state = FLOW_STATES.get(ctx);
  if (!state) {
    state = {
      serverUrl: '',
      serverName: '',
      authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD],
      selectedMethod: JELLYFIN_AUTH_METHOD.PASSWORD,
      session: null,
    };
    FLOW_STATES.set(ctx, state);
  }
  return state;
};

/** Creates a 3-step gated `AuthFlowPlugin` for Jellyfin server probe, method selection, and sign-in. */
export const createJellyfinAuthFlowPlugin = (options: JellyfinAuthFlowOptions): AuthFlowPlugin => {
  const c = (key: ConnectionLabelKey): string => resolveConnectionCopy(key, options.t);
  const methodLabels = buildMethodLabels(options.t);

  return {
    id: JELLYFIN_AUTH_PLUGIN_ID,
    title: c(CONNECTION_LABEL_KEY.JELLYFIN_FLOW_TITLE),
    initialContext: (): Record<string, unknown> => {
      const ctx: Record<string, unknown> = {};
      FLOW_STATES.set(ctx, {
        serverUrl: options.defaultServerUrl ?? '',
        serverName: '',
        authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD],
        selectedMethod: JELLYFIN_AUTH_METHOD.PASSWORD,
        session: null,
      });
      return ctx;
    },
    steps: [
      {
        id: JELLYFIN_AUTH_STEP_ID.SERVER, title: c(CONNECTION_LABEL_KEY.JELLYFIN_SERVER_TITLE), primaryActionLabel: c(CONNECTION_LABEL_KEY.STEP_SERVER_CTA),
        subtitle: c(CONNECTION_LABEL_KEY.JELLYFIN_SERVER_SUBTITLE),
        fields: () => [{ name: 'serverUrl', label: c(CONNECTION_LABEL_KEY.JELLYFIN_SERVER_LABEL), type: AUTH_FLOW_FIELD_TYPE.URL, placeholder: c(CONNECTION_LABEL_KEY.STEP_SERVER_PLACEHOLDER), value: options.defaultServerUrl ?? '', required: true }],
        validateAndAdvance: async (values, ctx) => {
          const rawUrl = (values['serverUrl'] ?? '').trim();
          if (!rawUrl) return { ok: false, error: c(CONNECTION_LABEL_KEY.JELLYFIN_SERVER_ERROR) };

          const probed = await options.probeServer(rawUrl);
          if (!probed.ok) return { ok: false, error: probed.error };

          const state = readFlowState(ctx);
          const methods = probed.authMethods.length > 0 ? probed.authMethods : ([JELLYFIN_AUTH_METHOD.PASSWORD] as const);
          state.serverUrl = rawUrl;
          state.serverName = probed.serverName;

          state.authMethods = methods;
          state.selectedMethod = methods[0] ?? JELLYFIN_AUTH_METHOD.PASSWORD;
          return { ok: true };
        },
      },
      {
        id: JELLYFIN_AUTH_STEP_ID.METHOD, title: c(CONNECTION_LABEL_KEY.JELLYFIN_METHOD_TITLE), primaryActionLabel: c(CONNECTION_LABEL_KEY.CTA_CONTINUE),
        subtitle: c(CONNECTION_LABEL_KEY.JELLYFIN_METHOD_SUBTITLE),
        shouldSkip: (ctx) => readFlowState(ctx).authMethods.length <= 1,
        fields: (ctx): ReadonlyArray<AuthFlowStepField> => {
          const state = readFlowState(ctx);
          return [{ name: 'method', label: c(CONNECTION_LABEL_KEY.JELLYFIN_METHOD_LABEL), type: AUTH_FLOW_FIELD_TYPE.SELECT, value: state.selectedMethod, options: state.authMethods.map((m) => ({ value: m, label: methodLabels[m] })) }];
        },
        validateAndAdvance: (values, ctx) => {
          const chosen = values['method'];
          if (!isJellyfinAuthMethod(chosen)) return { ok: false, error: c(CONNECTION_LABEL_KEY.JELLYFIN_METHOD_ERROR) };
          readFlowState(ctx).selectedMethod = chosen;
          return { ok: true };
        },
      },
      {
        id: JELLYFIN_AUTH_STEP_ID.AUTHENTICATE,
        title: c(CONNECTION_LABEL_KEY.STEP_AUTH_CTA),
        subtitle: c(CONNECTION_LABEL_KEY.JELLYFIN_AUTH_SUBTITLE),
        primaryActionLabel: c(CONNECTION_LABEL_KEY.STEP_AUTH_CTA),
        fields: (ctx): ReadonlyArray<AuthFlowStepField> => {
          const state = readFlowState(ctx);
          if (state.selectedMethod === JELLYFIN_AUTH_METHOD.QUICK_CONNECT) {
            return [{ name: 'server', label: c(CONNECTION_LABEL_KEY.JELLYFIN_TARGET_SERVER_LABEL), type: AUTH_FLOW_FIELD_TYPE.READONLY, value: state.serverName || state.serverUrl }];
          }
          return [
            { name: 'username', label: c(CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_LABEL), type: AUTH_FLOW_FIELD_TYPE.TEXT, placeholder: c(CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_PLACEHOLDER), required: true },
            { name: 'password', label: c(CONNECTION_LABEL_KEY.STEP_AUTH_PASSWORD_LABEL), type: AUTH_FLOW_FIELD_TYPE.PASSWORD, placeholder: c(CONNECTION_LABEL_KEY.STEP_AUTH_PASSWORD_PLACEHOLDER) },
          ];
        },
        validateAndAdvance: async (values, ctx) => {
          const state = readFlowState(ctx);
          if (state.selectedMethod === JELLYFIN_AUTH_METHOD.QUICK_CONNECT) {
            if (!options.authenticateQuickConnect) return { ok: false, error: c(CONNECTION_LABEL_KEY.JELLYFIN_QC_UNCONFIGURED) };
            const res = await options.authenticateQuickConnect({ serverUrl: state.serverUrl });
            if (!res.ok) return { ok: false, error: res.error };
            state.session = res.session;
            return { ok: true };
          }

          const username = (values['username'] ?? '').trim();
          if (!username) return { ok: false, error: c(CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_ERROR) };

          const res = await options.authenticatePassword({ serverUrl: state.serverUrl, username, password: values['password'] ?? '' });
          if (!res.ok) return { ok: false, error: res.error };
          state.session = res.session;
          return { ok: true };
        },
      },
    ],
    onComplete: async (ctx) => {
      const session = readFlowState(ctx).session;
      if (session) await options.onAuthenticated(session);
    },
  };
};
