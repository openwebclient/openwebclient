import type { WorkbenchViewRenderContext } from './types.ts';

/** Populates `/profiles` `<sbc-profile-switcher>` from the active backend snapshot. */
export function renderProfilesView(ctx: WorkbenchViewRenderContext): void {
  if (ctx.els.profilesEl && ctx.activeBackend) {
    ctx.els.profilesEl.profiles = ctx.activeBackend.profiles;
  }
}
