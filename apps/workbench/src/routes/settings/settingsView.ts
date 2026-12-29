import { selectSettings } from '../../shared/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Updates `/settings` `<sbc-settings-panel>` and runtime server switcher with device diagnostics. */
export const renderSettingsView = (ctx: WorkbenchViewRenderContext): void => {
  const settingsEl = ctx.els.settingsEl;
  if (settingsEl) {
    settingsEl.settings = selectSettings(ctx.store);
    settingsEl.deviceInfo = {
      targetId: ctx.deviceContext.targetId,
      clientClass: ctx.deviceContext.clientClass,
      inputMode: ctx.inputManager.getMode(),
      basePath: ctx.router.basePath,
      packaged: ctx.router.packaged,
      playbackProfile: ctx.deviceContext.playbackProfile,
    };
  }
  if (ctx.els.serverSwitcherEl) {
    ctx.renderServerSwitcher?.(ctx.els.serverSwitcherEl);
  }
};
