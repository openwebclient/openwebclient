import { SERVER_PROVIDER_FLAVORS } from '@openwebclient/backend-contract';
import { renderSharedSettingsView, type SharedSettingsBackendSummary } from '@openwebclient/app-kit/views';
import { selectPlayerState, selectSettings, WORKBENCH_DEFAULTS, type WorkbenchViewRenderContext } from '../../shared/index.ts';

const buildBackendSummary = (ctx: WorkbenchViewRenderContext): SharedSettingsBackendSummary => {
  const b = ctx.activeBackend;
  const diLayer =
    b?.flavor === SERVER_PROVIDER_FLAVORS.JELLYFIN
      ? 'Self-Hosted Media Server'
      : b?.flavor === SERVER_PROVIDER_FLAVORS.OTT
        ? 'HTTPS / OTT Catalog'
        : 'Local Mock Sandbox';
  const isAuthed = b?.backendId === SERVER_PROVIDER_FLAVORS.JELLYFIN && (b.profiles?.length ?? 0) > 0;

  return {
    diLayer,
    providerLabel: b?.label ?? 'Local Mock',
    endpoint: b?.capabilitiesSummary ?? 'In-memory / Local',
    sessionStatus: isAuthed ? 'Authenticated' : 'Guest / Unauthenticated',
    supportedTabs: ['general', 'servers', 'subtitles', 'privacy', 'legal'],
  };
};

const SUPPORTED_TABS = new Set(['general', 'servers', 'subtitles', 'privacy', 'legal']);
let lastAutoOpenedReauthRoute: string | null = null;

const parseSettingsQuery = (ctx: WorkbenchViewRenderContext): { tab?: string; reauth: boolean; key: string } => {
  const qIdx = ctx.route.indexOf('?');
  const searchStr = qIdx >= 0 ? ctx.route.slice(qIdx + 1) : (typeof window !== 'undefined' ? window.location.search.replace(/^\?/, '') : '');
  const params = new URLSearchParams(searchStr);
  const queryMap = ctx.router?.getCurrent?.()?.query;

  const rawTab = (params.get('tab') ?? queryMap?.['tab'] ?? '').trim();
  const reauth = (params.get('reauth') ?? queryMap?.['reauth']) === '1';
  return {
    ...(SUPPORTED_TABS.has(rawTab) ? { tab: rawTab } : {}),
    reauth,
    key: `${ctx.route}?${searchStr}`,
  };
};

/** Renders `/settings` with `<sbc-settings-router>`, `<sbc-subtitle-previewer>`, theme toggle, and unified connection workflow. */
export const renderSettingsView = (ctx: WorkbenchViewRenderContext): void => {
  const settings = selectSettings(ctx.store);
  const query = parseSettingsQuery(ctx);
  const deviceInfo = {
    targetId: ctx.deviceContext.targetId,
    clientClass: ctx.deviceContext.clientClass,
    inputMode: ctx.inputManager.getMode(),
    backendId: ctx.activeBackend?.backendId ?? WORKBENCH_DEFAULTS.storageScope,
    capabilities: ctx.activeBackend?.capabilitiesSummary ?? WORKBENCH_DEFAULTS.storageScope,
    basePath: ctx.router.basePath,
    packaged: ctx.router.packaged,
    playbackProfile: ctx.deviceContext.playbackProfile,
  };

  const res = renderSharedSettingsView({
    host: ctx.viewHost,
    settings,
    deviceInfo,
    backendSummary: buildBackendSummary(ctx),
    subtitleStyle: selectPlayerState(ctx.player).subtitleStyle ?? null,
    renderServerSwitcher: null,
    onOpenConnectionFlow: ctx.openBackendConnectionFlow ?? null,
    includeThemeToggle: true,
  });

  if (query.tab && res.settingsRouterEl) res.settingsRouterEl.activeTab = query.tab;
  if (query.reauth && ctx.openBackendConnectionFlow && lastAutoOpenedReauthRoute !== query.key) {
    lastAutoOpenedReauthRoute = query.key;
    ctx.openBackendConnectionFlow();
  }
};
