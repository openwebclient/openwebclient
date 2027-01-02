import { APP_VIEW_ID, type ExtendedAppViewId, type LazyViewLoader } from '@openwebclient/app-kit/routing';
import {
  renderSharedAdminView,
  renderSharedAuthView,
  renderSharedCalendarView,
  renderSharedCastView,
  renderSharedCommunityView,
  renderSharedDownloadsView,
  renderSharedEndSlateView,
  renderSharedErrorView,
  renderSharedForceUpdateView,
  renderSharedHistoryView,
  renderSharedLibrariesView,
  renderSharedListsView,
  renderSharedLiveCountdownView,
  renderSharedMetadataView,
  renderSharedMigrationView,
  renderSharedMusicView,
  renderSharedOnboardingView,
  renderSharedPhotosView,
  renderSharedPlansView,
  renderSharedProfileCustomizeView,
  renderSharedSessionExpiredView,
  renderSharedSoftRegisterView,
  renderSharedSyncplayView,
  renderSharedTosView,
  renderSharedWizardView,
} from '@openwebclient/app-kit/views';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

const loader = (fn: (host: HTMLElement, ctx: WorkbenchViewRenderContext) => void): LazyViewLoader<WorkbenchViewRenderContext> =>
  async () => (ctx: WorkbenchViewRenderContext) => {
    if (ctx.viewHost) fn(ctx.viewHost, ctx);
  };

/** Compile-time-exhaustive extended view loader table (26 views) delegating straight to `@openwebclient/app-kit/views`. */
export const EXTENDED_VIEW_LOADERS: Readonly<Record<ExtendedAppViewId, LazyViewLoader<WorkbenchViewRenderContext>>> = Object.freeze({
  [APP_VIEW_ID.LIBRARIES]: loader((host, ctx) => { renderSharedLibrariesView({ host, items: ctx.activeItems }); }),
  [APP_VIEW_ID.MUSIC]: loader((host) => { renderSharedMusicView({ host }); }),
  [APP_VIEW_ID.PHOTOS]: loader((host, ctx) => {
    renderSharedPhotosView({
      host,
      photos: ctx.activeItems.slice(0, 6).map((i) => ({ id: i.id, title: i.title, url: i.posterUrl ?? '' })),
    });
  }),
  [APP_VIEW_ID.DOWNLOADS]: loader((host) => { renderSharedDownloadsView({ host, downloads: [] }); }),
  [APP_VIEW_ID.HISTORY]: loader((host, ctx) => { renderSharedHistoryView({ host, items: ctx.activeItems }); }),
  [APP_VIEW_ID.LISTS]: loader((host) => { renderSharedListsView({ host }); }),
  [APP_VIEW_ID.CALENDAR]: loader((host) => { renderSharedCalendarView({ host }); }),
  [APP_VIEW_ID.CAST]: loader((host) => { renderSharedCastView({ host, supported: true, selectedSessionId: null, sessions: [] }); }),
  [APP_VIEW_ID.COMMUNITY]: loader((host, ctx) => {
    const item = ctx.activeItems[0];
    renderSharedCommunityView({ host, itemId: ctx.params['id'] ?? item?.id ?? 'item-1', title: item?.title ?? 'Community' });
  }),
  [APP_VIEW_ID.SYNCPLAY]: loader((host, ctx) => {
    renderSharedSyncplayView({ host, syncState: { roomId: 'room-1', participants: ['Primary Viewer'], itemTitle: ctx.activePlayingItem?.title ?? null } });
  }),
  [APP_VIEW_ID.LIVE_COUNTDOWN]: loader((host, ctx) => {
    const id = ctx.params['id'] ?? 'live-event';
    renderSharedLiveCountdownView({ host, id, title: ctx.activeItems.find((i) => i.id === id)?.title ?? 'Upcoming Broadcast' });
  }),
  [APP_VIEW_ID.END_SLATE]: loader((host, ctx) => { renderSharedEndSlateView({ host, upNextItem: ctx.activeItems[1] ?? ctx.activeItems[0] ?? null }); }),
  [APP_VIEW_ID.AUTH]: loader((host) => { renderSharedAuthView({ host, mode: 'quick-connect' }); }),
  [APP_VIEW_ID.PROFILE_CUSTOMIZE]: loader((host, ctx) => {
    const raw = ctx.activeBackend?.profiles ?? [{ id: 'p-1', name: 'Primary Viewer', isPrimary: true }];
    const profiles = raw.map((p, idx) => ({ id: p.id ?? `p-${idx}`, name: p.name ?? `Viewer ${idx + 1}` }));
    renderSharedProfileCustomizeView({ host, profileName: profiles[0]?.name ?? 'Primary Viewer', profiles });
  }),
  [APP_VIEW_ID.PLANS]: loader((host) => { renderSharedPlansView({ host, billingProvider: 'stripe' }); }),
  [APP_VIEW_ID.ONBOARDING]: loader((host) => { renderSharedOnboardingView(host); }),
  [APP_VIEW_ID.MIGRATION]: loader((host) => { renderSharedMigrationView(host); }),
  [APP_VIEW_ID.SOFT_REGISTER]: loader((host) => { renderSharedSoftRegisterView(host); }),
  [APP_VIEW_ID.TOS]: loader((host) => { renderSharedTosView({ host }); }),
  [APP_VIEW_ID.SERVERS]: async () => (ctx: WorkbenchViewRenderContext) => {
    if (ctx.viewHost && !ctx.viewHost.querySelector('[data-servers-view-slot]')) {
      const slot = document.createElement('div');
      slot.setAttribute('data-servers-view-slot', 'true');
      ctx.viewHost.appendChild(slot);
    }
    setTimeout(() => {
      if (ctx.router.getCurrent?.()?.path === '/servers') ctx.router.navigate('/settings?tab=servers');
    }, 250);
  },
  [APP_VIEW_ID.ADMIN]: loader((host) => { renderSharedAdminView({ host }); }),
  [APP_VIEW_ID.WIZARD]: loader((host) => { renderSharedWizardView(host); }),
  [APP_VIEW_ID.METADATA]: loader((host, ctx) => {
    const item = ctx.activeItems.find((i) => i.id === ctx.params['id']) ?? ctx.activeItems[0];
    renderSharedMetadataView({ host, id: item?.id ?? 'item-1', title: item?.title ?? 'Metadata' });
  }),
  [APP_VIEW_ID.FORCE_UPDATE]: loader((host) => { renderSharedForceUpdateView({ host, version: '0.1.34', minVersion: '0.1.34' }); }),
  [APP_VIEW_ID.SESSION_EXPIRED]: loader((host) => { renderSharedSessionExpiredView(host); }),
  [APP_VIEW_ID.ERROR]: loader((host, ctx) => { renderSharedErrorView({ host, fallbackPath: ctx.route || '/' }); }),
});
