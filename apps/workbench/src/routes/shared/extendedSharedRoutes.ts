import type { ExtendedAppViewId, LazyViewLoader } from '@openwebclient/app-kit/routing';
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
  renderSharedServersView,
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
  libraries: loader((host, ctx) => { renderSharedLibrariesView({ host, items: ctx.activeItems }); }),
  music: loader((host) => { renderSharedMusicView({ host }); }),
  photos: loader((host, ctx) => {
    renderSharedPhotosView({
      host,
      photos: ctx.activeItems.slice(0, 6).map((i) => ({ id: i.id, title: i.title, url: i.posterUrl ?? '' })),
    });
  }),
  downloads: loader((host) => { renderSharedDownloadsView({ host, downloads: [] }); }),
  history: loader((host, ctx) => { renderSharedHistoryView({ host, items: ctx.activeItems }); }),
  lists: loader((host) => { renderSharedListsView({ host }); }),
  calendar: loader((host) => { renderSharedCalendarView({ host }); }),
  cast: loader((host) => { renderSharedCastView({ host, supported: true, selectedSessionId: null, sessions: [] }); }),
  community: loader((host, ctx) => {
    const item = ctx.activeItems[0];
    renderSharedCommunityView({ host, itemId: ctx.params['id'] ?? item?.id ?? 'item-1', title: item?.title ?? 'Community' });
  }),
  syncplay: loader((host, ctx) => {
    renderSharedSyncplayView({ host, syncState: { roomId: 'room-1', participants: ['Primary Viewer'], itemTitle: ctx.activePlayingItem?.title ?? null } });
  }),
  'live-countdown': loader((host, ctx) => {
    const id = ctx.params['id'] ?? 'live-event';
    renderSharedLiveCountdownView({ host, id, title: ctx.activeItems.find((i) => i.id === id)?.title ?? 'Upcoming Broadcast' });
  }),
  'end-slate': loader((host, ctx) => { renderSharedEndSlateView({ host, upNextItem: ctx.activeItems[1] ?? ctx.activeItems[0] ?? null }); }),
  auth: loader((host) => { renderSharedAuthView({ host, mode: 'quick-connect' }); }),
  'profile-customize': loader((host, ctx) => {
    const raw = ctx.activeBackend?.profiles ?? [{ id: 'p-1', name: 'Primary Viewer', isPrimary: true }];
    const profiles = raw.map((p, idx) => ({ id: p.id ?? `p-${idx}`, name: p.name ?? `Viewer ${idx + 1}` }));
    renderSharedProfileCustomizeView({ host, profileName: profiles[0]?.name ?? 'Primary Viewer', profiles });
  }),
  plans: loader((host) => { renderSharedPlansView({ host, billingProvider: 'stripe' }); }),
  onboarding: loader((host) => { renderSharedOnboardingView(host); }),
  migration: loader((host) => { renderSharedMigrationView(host); }),
  'soft-register': loader((host) => { renderSharedSoftRegisterView(host); }),
  tos: loader((host) => { renderSharedTosView({ host }); }),
  servers: loader((host, ctx) => {
    renderSharedServersView({
      host,
      servers: [{ id: 'demo-jellyfin', name: 'Local Demo Jellyfin', url: 'http://localhost:8096' }],
      activeServerId: 'demo-jellyfin',
      renderServerSwitcher: ctx.activeBackend?.flavor === 'jellyfin' ? (ctx.renderServerSwitcher ?? null) : null,
    });
  }),
  admin: loader((host) => { renderSharedAdminView({ host }); }),
  wizard: loader((host) => { renderSharedWizardView(host); }),
  metadata: loader((host, ctx) => {
    const item = ctx.activeItems.find((i) => i.id === ctx.params['id']) ?? ctx.activeItems[0];
    renderSharedMetadataView({ host, id: item?.id ?? 'item-1', title: item?.title ?? 'Metadata' });
  }),
  'force-update': loader((host) => { renderSharedForceUpdateView({ host, version: '0.1.34', minVersion: '0.1.34' }); }),
  'session-expired': loader((host) => { renderSharedSessionExpiredView(host); }),
  error: loader((host, ctx) => { renderSharedErrorView({ host, fallbackPath: ctx.route || '/' }); }),
});
