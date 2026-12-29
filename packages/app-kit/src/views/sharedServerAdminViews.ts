import { ensureSharedChildEl, renderSharedPanelHeader } from './domHelpers.ts';

/** Normalized error-screen payload for `<sbc-error-screen>`. */
export interface SharedErrorScreenInfo {
  readonly code: string;
  readonly category: 'network' | 'auth' | 'drm' | 'media' | 'storage' | 'unknown';
  readonly message: string;
  readonly retryable: boolean;
}

const ERR_CATS: Readonly<Record<string, SharedErrorScreenInfo['category']>> = {
  network: 'network',
  auth: 'auth',
  drm: 'drm',
  media: 'media',
  storage: 'storage',
};

const isRecordValue = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Maps a stored `activeError` record or fallback path into `<sbc-error-screen>` info. */
export const toErrorScreenInfo = (raw: unknown, fallbackPath: string): SharedErrorScreenInfo => {
  if (isRecordValue(raw) && typeof raw['message'] === 'string') {
    const cat = typeof raw['category'] === 'string' ? raw['category'] : '';
    return {
      code: typeof raw['code'] === 'string' ? raw['code'] : 'ERR_UNKNOWN',
      category: ERR_CATS[cat] ?? 'unknown',
      message: raw['message'],
      retryable: typeof raw['retryable'] === 'boolean' ? raw['retryable'] : false,
    };
  }
  return { code: 'ERR_NOT_FOUND', category: 'unknown', message: `Route not found: ${fallbackPath}`, retryable: false };
};

/** Options for rendering the `/servers` multi-server connection switcher view. */
export interface SharedServersViewOptions {
  readonly host: HTMLElement;
  readonly servers: ReadonlyArray<{ readonly id: string; readonly name: string; readonly url: string; readonly flavor?: 'ott' | 'jellyfin' }>;
  readonly activeServerId?: string | null;
  readonly renderServerSwitcher?: ((host: HTMLElement) => void) | null;
}

/** Renders the `/servers` multi-server connection switcher view. */
export const renderSharedServersView = (options: SharedServersViewOptions): HTMLElement => {
  renderSharedPanelHeader(options.host, 'Connect Media Server', 'Manage saved Jellyfin, OTT, or LAN gateway servers.');
  if (options.renderServerSwitcher) {
    const slot = ensureSharedChildEl(options.host, '[data-servers-view-slot]', 'div', (el) => {
      el.setAttribute('data-servers-view-slot', 'true');
    });
    options.renderServerSwitcher(slot);
    return slot;
  }
  return ensureSharedChildEl(options.host, 'sbc-server-switcher', 'sbc-server-switcher', (el) => {
    Object.assign(el, {
      servers: [...options.servers],
      ...(options.activeServerId !== undefined ? { activeServerId: options.activeServerId } : {}),
    });
  });
};

/** Options for rendering the `/admin` server administration console view. */
export interface SharedAdminViewOptions {
  readonly host: HTMLElement;
  readonly serverName?: string;
  readonly version?: string;
  readonly hwAcceleration?: string;
  readonly scheduledTasks?: ReadonlyArray<{ readonly id: string; readonly name: string; readonly state: string }>;
}

/** Renders the `/admin` server administration and scheduled-tasks console view. */
export const renderSharedAdminView = (options: SharedAdminViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, 'sbc-server-admin-console', 'sbc-server-admin-console', (el) => {
    Object.assign(el, {
      adminState: {
        serverName: options.serverName ?? 'OpenClient Server',
        version: options.version ?? '10.10.2',
        hwAcceleration: options.hwAcceleration ?? 'videotoolbox',
        scheduledTasks: options.scheduledTasks
          ? [...options.scheduledTasks]
          : [{ id: 'scan-lib', name: 'Scan Library', state: 'Idle' }],
      },
    });
  });

/** Renders the `/wizard` initial server startup setup wizard view. */
export const renderSharedWizardView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, 'sbc-setup-wizard', 'sbc-setup-wizard');

/** Options for rendering the `/metadata/:id` item metadata editor view. */
export interface SharedMetadataViewOptions {
  readonly host: HTMLElement;
  readonly id: string;
  readonly title: string;
  readonly overview?: string;
  readonly rating?: string;
}

/** Renders the `/metadata/:id` item metadata editor and identification view. */
export const renderSharedMetadataView = (options: SharedMetadataViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, 'sbc-metadata-editor', 'sbc-metadata-editor', (el) => {
    Object.assign(el, {
      item: {
        id: options.id,
        title: options.title,
        overview: options.overview ?? '',
        rating: options.rating ?? 'NR',
      },
    });
  });

/** Options for rendering the `/force-update` minimum client version compliance gate view. */
export interface SharedForceUpdateViewOptions {
  readonly host: HTMLElement;
  readonly version?: string;
  readonly minVersion?: string;
}

/** Renders the `/force-update` minimum client version compliance gate view. */
export const renderSharedForceUpdateView = (options: SharedForceUpdateViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, 'sbc-compliance-gate', 'sbc-compliance-gate', (el) => {
    Object.assign(el, {
      gateState: {
        kind: 'force-update',
        version: options.version ?? '0.1.0',
        minVersion: options.minVersion ?? '0.2.0',
      },
    });
  });

/** Renders the `/session-expired` re-authentication compliance gate view. */
export const renderSharedSessionExpiredView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, 'sbc-compliance-gate', 'sbc-compliance-gate', (el) => {
    Object.assign(el, { gateState: { kind: 'session-expired' } });
  });

/** Options for rendering the `/error` and `*` fallback error-recovery screen view. */
export interface SharedErrorViewOptions {
  readonly host: HTMLElement;
  readonly activeError?: unknown;
  readonly fallbackPath: string;
}

/** Renders the `/error` and `*` fallback error-recovery screen view. */
export const renderSharedErrorView = (options: SharedErrorViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, 'sbc-error-screen', 'sbc-error-screen', (el) => {
    Object.assign(el, { errorInfo: toErrorScreenInfo(options.activeError, options.fallbackPath) });
  });
