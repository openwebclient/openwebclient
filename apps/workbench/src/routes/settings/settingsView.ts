import { SERVER_PROVIDER_FLAVORS } from '@openwebclient/backend-contract';
import { renderSharedSettingsView, type SharedSettingsBackendSummary } from '@openwebclient/app-kit/views';
import { selectPlayerState, selectSettings, type WorkbenchViewRenderContext } from '../../shared/index.ts';

const buildBackendSummary = (ctx: WorkbenchViewRenderContext): SharedSettingsBackendSummary => {
  const b = ctx.activeBackend;
  const diLayer =
    b?.flavor === 'jellyfin'
      ? 'Self-Hosted Media Server'
      : b?.flavor === 'ott'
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

/** Renders `/settings` with `<sbc-settings-router>`, `<sbc-subtitle-previewer>`, theme toggle, and unified connection workflow. */
export const renderSettingsView = (ctx: WorkbenchViewRenderContext): void => {
  const settings = selectSettings(ctx.store);
  const deviceInfo = {
    targetId: ctx.deviceContext.targetId,
    clientClass: ctx.deviceContext.clientClass,
    inputMode: ctx.inputManager.getMode(),
    backendId: ctx.activeBackend?.backendId ?? 'local',
    capabilities: ctx.activeBackend?.capabilitiesSummary ?? 'local',
    basePath: ctx.router.basePath,
    packaged: ctx.router.packaged,
    playbackProfile: ctx.deviceContext.playbackProfile,
  };

  renderSharedSettingsView({
    host: ctx.viewHost,
    settings,
    deviceInfo,
    backendSummary: buildBackendSummary(ctx),
    subtitleStyle: selectPlayerState(ctx.player).subtitleStyle ?? null,
    renderServerSwitcher: ctx.activeBackend?.flavor === 'jellyfin' ? (ctx.renderServerSwitcher ?? null) : null,
    onOpenConnectionFlow: ctx.openBackendConnectionFlow ?? null,
    includeThemeToggle: true,
  });
};
