import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Populates `/profiles` `<sbc-profile-switcher>` from the active backend snapshot. */
export const renderProfilesView = (ctx: WorkbenchViewRenderContext): void => {
  if (ctx.els.profilesEl && ctx.activeBackend) {
    ctx.els.profilesEl.profiles = ctx.activeBackend.profiles;
  }
};
