import type { AuthFlowPlugin, AuthFlowStepField } from '@openwebclient/data-types/account';

/** Supported Jellyfin authentication methods for stepped login. */
export type JellyfinAuthMethod = 'password' | 'quick-connect';

/** Authenticated Jellyfin session returned on Step 3 completion. */
export interface JellyfinAuthSession {
  readonly serverUrl: string;
  readonly serverName: string;
  readonly user: { readonly id: string; readonly name: string };
  readonly accessToken: string;
}

/** Result returned by `JellyfinAuthFlowOptions.probeServer`. */
export type JellyfinProbeResult =
  | { readonly ok: true; readonly serverName: string; readonly authMethods: ReadonlyArray<JellyfinAuthMethod> }
  | { readonly ok: false; readonly error: string };

/** Result returned by `authenticatePassword` or `authenticateQuickConnect`. */
export type JellyfinAuthResult =
  | { readonly ok: true; readonly session: JellyfinAuthSession }
  | { readonly ok: false; readonly error: string };

/** Dependency injection contract for `createJellyfinAuthFlowPlugin`. */
export interface JellyfinAuthFlowOptions {
  readonly defaultServerUrl?: string;
  readonly probeServer: (serverUrl: string) => Promise<JellyfinProbeResult> | JellyfinProbeResult;
  readonly authenticatePassword: (input: {
    readonly serverUrl: string;
    readonly username: string;
    readonly password: string;
  }) => Promise<JellyfinAuthResult> | JellyfinAuthResult;
  readonly authenticateQuickConnect?: (input: { readonly serverUrl: string }) => Promise<JellyfinAuthResult> | JellyfinAuthResult;
  readonly onAuthenticated: (session: JellyfinAuthSession) => Promise<void> | void;
}

interface JellyfinFlowState {
  serverUrl: string;
  serverName: string;
  authMethods: ReadonlyArray<JellyfinAuthMethod>;
  selectedMethod: JellyfinAuthMethod;
  session: JellyfinAuthSession | null;
}

const METHOD_LABELS: Readonly<Record<JellyfinAuthMethod, string>> = {
  password: 'Username & Password',
  'quick-connect': 'Quick Connect',
};

const FLOW_STATES = new WeakMap<object, JellyfinFlowState>();

const readFlowState = (ctx: Record<string, unknown>): JellyfinFlowState => {
  let state = FLOW_STATES.get(ctx);
  if (!state) {
    state = { serverUrl: '', serverName: '', authMethods: ['password'], selectedMethod: 'password', session: null };
    FLOW_STATES.set(ctx, state);
  }
  return state;
};

/** Creates a 3-step gated `AuthFlowPlugin` for Jellyfin server probe, method selection, and sign-in. */
export const createJellyfinAuthFlowPlugin = (options: JellyfinAuthFlowOptions): AuthFlowPlugin => ({
  id: 'jellyfin-auth',
  title: 'Connect to Jellyfin',
  initialContext: (): Record<string, unknown> => {
    const ctx: Record<string, unknown> = {};
    FLOW_STATES.set(ctx, { serverUrl: options.defaultServerUrl ?? '', serverName: '', authMethods: ['password'], selectedMethod: 'password', session: null });
    return ctx;
  },
  steps: [
    {
      id: 'server', title: 'Select Jellyfin Server', primaryActionLabel: 'Connect & Probe',
      subtitle: 'Enter your server URL to verify connectivity and supported sign-in methods.',
      fields: () => [{ name: 'serverUrl', label: 'Server URL', type: 'url', placeholder: 'https://jellyfin.example.com', value: options.defaultServerUrl ?? '', required: true }],
      validateAndAdvance: async (values, ctx) => {
        const rawUrl = (values['serverUrl'] ?? '').trim();
        if (!rawUrl) return { ok: false, error: 'Please enter a Jellyfin server URL.' };

        const probed = await options.probeServer(rawUrl);
        if (!probed.ok) return { ok: false, error: probed.error };

        const state = readFlowState(ctx);
        const methods = probed.authMethods.length > 0 ? probed.authMethods : (['password'] as const);
        state.serverUrl = rawUrl;
        state.serverName = probed.serverName;

        state.authMethods = methods;
        state.selectedMethod = methods[0] ?? 'password';
        return { ok: true };
      },
    },
    {
      id: 'method', title: 'Choose Sign-In Method', primaryActionLabel: 'Continue',
      subtitle: 'Select how you want to authenticate with this server.',
      shouldSkip: (ctx) => readFlowState(ctx).authMethods.length <= 1,
      fields: (ctx): ReadonlyArray<AuthFlowStepField> => {
        const state = readFlowState(ctx);
        return [{ name: 'method', label: 'Authentication Method', type: 'select', value: state.selectedMethod, options: state.authMethods.map((m) => ({ value: m, label: METHOD_LABELS[m] })) }];
      },
      validateAndAdvance: (values, ctx) => {
        const chosen = values['method'];
        if (chosen !== 'password' && chosen !== 'quick-connect') return { ok: false, error: 'Select a valid sign-in method.' };
        readFlowState(ctx).selectedMethod = chosen;
        return { ok: true };
      },
    },
    {
      id: 'authenticate',
      title: 'Sign In',
      subtitle: 'Authenticate to hydrate your personal libraries and playback state.',
      primaryActionLabel: 'Sign In',
      fields: (ctx): ReadonlyArray<AuthFlowStepField> => {
        const state = readFlowState(ctx);
        if (state.selectedMethod === 'quick-connect') {
          return [{ name: 'server', label: 'Target Server', type: 'readonly', value: state.serverName || state.serverUrl }];
        }
        return [
          { name: 'username', label: 'Username', type: 'text', placeholder: 'alice', required: true },
          { name: 'password', label: 'Password', type: 'password', placeholder: 'Optional if blank' },
        ];
      },
      validateAndAdvance: async (values, ctx) => {
        const state = readFlowState(ctx);
        if (state.selectedMethod === 'quick-connect') {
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
