import { COMPLIANCE_GATE_KIND } from '@openwebclient/data-types/account';
import { ensureSharedChildEl, renderSharedPanelHeader } from './domHelpers.ts';
import { toErrorScreenInfo, type SharedErrorScreenInfo } from './error/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

export { toErrorScreenInfo, type SharedErrorScreenInfo };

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
  return ensureSharedChildEl(options.host, SBC_TAGS.SERVER_SWITCHER, SBC_TAGS.SERVER_SWITCHER, (el) => {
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
  ensureSharedChildEl(options.host, SBC_TAGS.SERVER_ADMIN_CONSOLE, SBC_TAGS.SERVER_ADMIN_CONSOLE, (el) => {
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
  ensureSharedChildEl(host, SBC_TAGS.SETUP_WIZARD, SBC_TAGS.SETUP_WIZARD);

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
  ensureSharedChildEl(options.host, SBC_TAGS.METADATA_EDITOR, SBC_TAGS.METADATA_EDITOR, (el) => {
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
  ensureSharedChildEl(options.host, SBC_TAGS.COMPLIANCE_GATE, SBC_TAGS.COMPLIANCE_GATE, (el) => {
    Object.assign(el, {
      gateState: {
        kind: COMPLIANCE_GATE_KIND.FORCE_UPDATE,
        version: options.version ?? '0.1.0',
        minVersion: options.minVersion ?? '0.2.0',
      },
    });
  });

/** Renders the `/session-expired` re-authentication compliance gate view. */
export const renderSharedSessionExpiredView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, SBC_TAGS.COMPLIANCE_GATE, SBC_TAGS.COMPLIANCE_GATE, (el) => {
    Object.assign(el, { gateState: { kind: COMPLIANCE_GATE_KIND.SESSION_EXPIRED } });
  });

/** Options for rendering the `/error` and `*` fallback error-recovery screen view. */
export interface SharedErrorViewOptions {
  readonly host: HTMLElement;
  readonly activeError?: unknown;
  readonly fallbackPath: string;
}

/** Renders the `/error` and `*` fallback error-recovery screen view. */
export const renderSharedErrorView = (options: SharedErrorViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.ERROR_SCREEN, SBC_TAGS.ERROR_SCREEN, (el) => {
    Object.assign(el, { errorInfo: toErrorScreenInfo(options.activeError, options.fallbackPath) });
  });
