import { AUTH_FLOW_FIELD_TYPE, type AuthFlowPlugin, type AuthFlowStepField } from '@openwebclient/data-types/account';
import {
  JELLYFIN_AUTH_METHOD,
  JELLYFIN_AUTH_PLUGIN_ID,
  JELLYFIN_AUTH_STEP_ID,
  isJellyfinAuthMethod,
  type JellyfinAuthMethod,
} from './enums.ts';
import type { JellyfinAuthFlowOptions, JellyfinAuthSession } from './types.ts';

export {
  JELLYFIN_AUTH_METHOD, JELLYFIN_AUTH_METHODS, JELLYFIN_AUTH_PLUGIN_ID, JELLYFIN_AUTH_STEP_ID, JELLYFIN_AUTH_STEP_IDS,
  isJellyfinAuthMethod, isJellyfinAuthStepId, type JellyfinAuthMethod, type JellyfinAuthStepId,
} from './enums.ts';
export type { JellyfinAuthFlowOptions, JellyfinAuthResult, JellyfinAuthSession, JellyfinProbeResult } from './types.ts';

interface JellyfinFlowState {
  serverUrl: string;
  serverName: string;
  authMethods: ReadonlyArray<JellyfinAuthMethod>;
  selectedMethod: JellyfinAuthMethod;
  session: JellyfinAuthSession | null;
}

const METHOD_LABELS: Readonly<Record<JellyfinAuthMethod, string>> = {
  [JELLYFIN_AUTH_METHOD.PASSWORD]: 'Username & Password',
  [JELLYFIN_AUTH_METHOD.QUICK_CONNECT]: 'Quick Connect',
};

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
export const createJellyfinAuthFlowPlugin = (options: JellyfinAuthFlowOptions): AuthFlowPlugin => ({
  id: JELLYFIN_AUTH_PLUGIN_ID,
  title: 'Connect to Jellyfin',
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
      id: JELLYFIN_AUTH_STEP_ID.SERVER, title: 'Select Jellyfin Server', primaryActionLabel: 'Connect & Probe',
      subtitle: 'Enter your server URL to verify connectivity and supported sign-in methods.',
      fields: () => [{ name: 'serverUrl', label: 'Server URL', type: AUTH_FLOW_FIELD_TYPE.URL, placeholder: 'https://jellyfin.example.com', value: options.defaultServerUrl ?? '', required: true }],
      validateAndAdvance: async (values, ctx) => {
        const rawUrl = (values['serverUrl'] ?? '').trim();
        if (!rawUrl) return { ok: false, error: 'Please enter a Jellyfin server URL.' };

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
      id: JELLYFIN_AUTH_STEP_ID.METHOD, title: 'Choose Sign-In Method', primaryActionLabel: 'Continue',
      subtitle: 'Select how you want to authenticate with this server.',
      shouldSkip: (ctx) => readFlowState(ctx).authMethods.length <= 1,
      fields: (ctx): ReadonlyArray<AuthFlowStepField> => {
        const state = readFlowState(ctx);
        return [{ name: 'method', label: 'Authentication Method', type: AUTH_FLOW_FIELD_TYPE.SELECT, value: state.selectedMethod, options: state.authMethods.map((m) => ({ value: m, label: METHOD_LABELS[m] })) }];
      },
      validateAndAdvance: (values, ctx) => {
        const chosen = values['method'];
        if (!isJellyfinAuthMethod(chosen)) return { ok: false, error: 'Select a valid sign-in method.' };
        readFlowState(ctx).selectedMethod = chosen;
        return { ok: true };
      },
    },
    {
      id: JELLYFIN_AUTH_STEP_ID.AUTHENTICATE,
      title: 'Sign In',
      subtitle: 'Authenticate to hydrate your personal libraries and playback state.',
      primaryActionLabel: 'Sign In',
      fields: (ctx): ReadonlyArray<AuthFlowStepField> => {
        const state = readFlowState(ctx);
        if (state.selectedMethod === JELLYFIN_AUTH_METHOD.QUICK_CONNECT) {
          return [{ name: 'server', label: 'Target Server', type: AUTH_FLOW_FIELD_TYPE.READONLY, value: state.serverName || state.serverUrl }];
        }
        return [
          { name: 'username', label: 'Username', type: AUTH_FLOW_FIELD_TYPE.TEXT, placeholder: 'alice', required: true },
          { name: 'password', label: 'Password', type: AUTH_FLOW_FIELD_TYPE.PASSWORD, placeholder: 'Optional if blank' },
        ];
      },
      validateAndAdvance: async (values, ctx) => {
        const state = readFlowState(ctx);
        if (state.selectedMethod === JELLYFIN_AUTH_METHOD.QUICK_CONNECT) {
          if (!options.authenticateQuickConnect) return { ok: false, error: 'Quick Connect is not configured for this client.' };
          const res = await options.authenticateQuickConnect({ serverUrl: state.serverUrl });
          if (!res.ok) return { ok: false, error: res.error };
          state.session = res.session;
          return { ok: true };
        }

        const username = (values['username'] ?? '').trim();
        if (!username) return { ok: false, error: 'Username is required.' };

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
});
