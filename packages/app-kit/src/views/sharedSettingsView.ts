import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { ensureSharedChildEl, renderSharedPanelHeader } from './domHelpers.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Active backend DI/provider/endpoint/session summary projected into `/settings`. */
export interface SharedSettingsBackendSummary {
  readonly diLayer?: string;
  readonly providerLabel?: string;
  readonly endpoint?: string;
  readonly sessionStatus?: string;
  readonly supportedTabs?: ReadonlyArray<string>;
}

/** Minimal `<sbc-settings-router>` element contract. */
export interface SharedSettingsRouterElementLike extends HTMLElement {
  settings?: object | undefined;
  deviceInfo?: object | null | undefined;
  backendSummary?: SharedSettingsBackendSummary | null | undefined;
  activeTab?: string | undefined;
}

/** Minimal `<sbc-subtitle-previewer>` element contract. */
export interface SharedSubtitlePreviewerElementLike extends HTMLElement {
  subtitleStyle?: object | null | undefined;
}

/** Options for rendering the unified `/settings` union-ceiling view. */
export interface SharedSettingsViewOptions {
  readonly host?: HTMLElement | null;
  readonly settingsRouterEl?: SharedSettingsRouterElementLike | null;
  readonly subtitlePreviewerEl?: SharedSubtitlePreviewerElementLike | null;
  readonly serverSwitcherHostEl?: HTMLElement | null;
  readonly settings: object;
  readonly deviceInfo: object;
  readonly backendSummary?: SharedSettingsBackendSummary | null | undefined;
  readonly subtitleStyle?: object | null | undefined;
  readonly renderServerSwitcher?: ((host: HTMLElement) => void) | null;
  readonly onOpenConnectionFlow?: (() => void) | null;
  readonly includeThemeToggle?: boolean;
}

/** Result handles returned by `renderSharedSettingsView`. */
export interface SharedSettingsViewResult {
  readonly settingsRouterEl: SharedSettingsRouterElementLike | null;
  readonly subtitlePreviewerEl: SharedSubtitlePreviewerElementLike | null;
  readonly serverSwitcherHostEl: HTMLElement | null;
  readonly connectionCardEl: HTMLElement | null;
}

const FLOW_HANDLERS = new WeakMap<object, (() => void) | null>();

const projectIntoSlot = (routerEl: SharedSettingsRouterElementLike | null, child: HTMLElement | null, slotName: string): void => {
  if (!child) return;
  if (typeof child.setAttribute === 'function') child.setAttribute('slot', slotName);
  if (!routerEl || typeof routerEl.appendChild !== 'function') return;
  if (Reflect.get(child, 'parentElement') !== routerEl) routerEl.appendChild(child);
};

const bindConnectionFlowTrigger = (target: EventTarget | null, eventName: string, handler: (() => void) | null): void => {
  if (!target) return;
  const hadEntry = FLOW_HANDLERS.has(target);
  FLOW_HANDLERS.set(target, handler);
  if (!hadEntry && typeof target.addEventListener === 'function') {
    target.addEventListener(eventName, () => { FLOW_HANDLERS.get(target)?.(); });
  }
};

/** Renders `/settings` with `<sbc-settings-router>` hosting slotted Appearance, unified Connection Workflow, and Captions panes. */
export const renderSharedSettingsView = (options: SharedSettingsViewOptions): SharedSettingsViewResult => {
  const { host } = options;
  if (host) {
    renderSharedPanelHeader(host, 'Playback & Device Settings', 'Backend connection, language, captions, and DeviceContext diagnostics.');
    const legacyPanel = host.querySelector(SBC_TAGS.SETTINGS_PANEL);
    if (legacyPanel) {
      legacyPanel.setAttribute('hidden', '');
      if (legacyPanel instanceof HTMLElement) legacyPanel.hidden = true;
    }
  }

  const routerEl =
    options.settingsRouterEl ??
    (host ? ensureSharedChildEl<SharedSettingsRouterElementLike>(host, SBC_TAGS.SETTINGS_ROUTER, SBC_TAGS.SETTINGS_ROUTER) : null);
  if (routerEl) {
    routerEl.settings = options.settings;
    routerEl.deviceInfo = options.deviceInfo;
    if (options.backendSummary !== undefined) routerEl.backendSummary = options.backendSummary;
    bindConnectionFlowTrigger(routerEl, 'sbc-open-connection-flow', options.onOpenConnectionFlow ?? null);
  }

  if (host && options.includeThemeToggle !== false && typeof document !== 'undefined') {
    projectIntoSlot(routerEl, ensureSharedChildEl(host, SBC_TAGS.THEME_TOGGLE, SBC_TAGS.THEME_TOGGLE), 'appearance');
  }

  const connectionCardEl = host
    ? ensureSharedChildEl(host, '[data-settings-connection-card]', 'div', (el) => { el.setAttribute('data-settings-connection-card', 'true'); })
    : null;
  if (connectionCardEl) {
    const summary = options.backendSummary;
    const detail = [summary?.diLayer, summary?.providerLabel, summary?.endpoint, summary?.sessionStatus].filter(Boolean).join(' · ') || 'Active backend connection';
    connectionCardEl.innerHTML = `<div class="sbc-connection-card"><div><strong>Backend Connection</strong><p>${escapeHtml(detail)}</p></div><button type="button" data-settings-connect-cta="true">Configure Backend &amp; Sign In</button></div>`;
    projectIntoSlot(routerEl, connectionCardEl, 'servers');
    const ctaBtn = connectionCardEl.querySelector?.('[data-settings-connect-cta]') ?? null;
    bindConnectionFlowTrigger(ctaBtn, 'click', options.onOpenConnectionFlow ?? null);
  }

  const serverHost =
    options.serverSwitcherHostEl ??
    (host ? ensureSharedChildEl(host, '#server-switcher-host, [data-settings-server-slot]', 'div', (el) => { el.setAttribute('data-settings-server-slot', 'true'); }) : null);
  projectIntoSlot(routerEl, serverHost, 'servers');
  if (serverHost && options.renderServerSwitcher) {
    serverHost.removeAttribute('hidden');
    if (typeof HTMLElement !== 'undefined' && serverHost instanceof HTMLElement) serverHost.hidden = false;
    options.renderServerSwitcher(serverHost);
  } else if (serverHost) {
    serverHost.innerHTML = '';
    serverHost.setAttribute('hidden', '');
    if (typeof HTMLElement !== 'undefined' && serverHost instanceof HTMLElement) serverHost.hidden = true;
  }

  const previewerEl =
    options.subtitlePreviewerEl ??
    (host ? ensureSharedChildEl<SharedSubtitlePreviewerElementLike>(host, SBC_TAGS.SUBTITLE_PREVIEWER, SBC_TAGS.SUBTITLE_PREVIEWER) : null);
  projectIntoSlot(routerEl, previewerEl, 'subtitles');
  if (previewerEl && options.subtitleStyle !== undefined) previewerEl.subtitleStyle = options.subtitleStyle;

  return { settingsRouterEl: routerEl, subtitlePreviewerEl: previewerEl, serverSwitcherHostEl: serverHost, connectionCardEl };
};
