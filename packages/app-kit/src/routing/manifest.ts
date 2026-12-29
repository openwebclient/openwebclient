import type { AppViewId, ComponentGroupId, RouteDescriptor, RouteLayoutVariant, RouteMountPolicy } from './types.ts';

type DescriptorTuple<TView extends AppViewId = AppViewId> = readonly [
  id: TView,
  tier: 'core' | 'extended',
  paths: readonly [string, ...string[]],
  label: string,
  navGroup: string | null,
  componentGroups: readonly ComponentGroupId[],
  layoutVariant: RouteLayoutVariant,
  mountPolicy: RouteMountPolicy,
  needsPlaybackEngine: boolean,
];

const toDescriptor = <TView extends AppViewId>(t: DescriptorTuple<TView>): RouteDescriptor<TView> =>
  Object.freeze({
    id: t[0], tier: t[1], paths: Object.freeze(t[2]), label: t[3], navGroup: t[4],
    componentGroups: Object.freeze(t[5]), layoutVariant: t[6], mountPolicy: t[7], needsPlaybackEngine: t[8],
  });

const ROWS: ReadonlyArray<DescriptorTuple> = [
  ['home', 'core', ['/'], 'Home', null, ['shell', 'discovery'], 'cinema-bleed', 'replace', false],
  ['browse', 'core', ['/browse'], 'Browse', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['library', 'core', ['/library/:id', '/library/:category'], 'Library', '/browse', ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['details', 'core', ['/details/:id'], 'Details', '/browse', ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['player', 'core', ['/player', '/player/:id', '/watch/:id'], 'Video Player', '/player', ['shell', 'player'], 'theater', 'managed-slot', true],
  ['live-tv', 'core', ['/live-tv'], 'Live TV', null, ['shell', 'player', 'live'], 'catalog-grid', 'replace', true],
  ['comics', 'core', ['/comics'], 'Comics & Manga', null, ['shell', 'books'], 'catalog-grid', 'replace', false],
  ['reader', 'core', ['/reader', '/reader/:id'], 'Reader', '/comics', ['shell', 'books'], 'theater', 'replace', false],
  ['watchlist', 'core', ['/watchlist'], 'My List', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['open-media', 'core', ['/open-media'], 'Open Media', null, ['shell', 'player'], 'utility', 'managed-slot', true],
  ['search', 'core', ['/search'], 'Search', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['profiles', 'core', ['/profiles'], 'Profiles', null, ['shell', 'account'], 'utility', 'replace', false],
  ['settings', 'core', ['/settings'], 'Settings', null, ['shell', 'account', 'player'], 'utility', 'replace', false],
  ['libraries', 'extended', ['/libraries'], 'Libraries', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['music', 'extended', ['/music'], 'Music', null, ['shell', 'music'], 'catalog-grid', 'replace', false],
  ['photos', 'extended', ['/photos'], 'Photos', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['downloads', 'extended', ['/downloads'], 'Downloads', null, ['shell', 'discovery'], 'utility', 'replace', false],
  ['history', 'extended', ['/history'], 'History', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['lists', 'extended', ['/lists'], 'Custom Lists', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['calendar', 'extended', ['/calendar'], 'Calendar', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['cast', 'extended', ['/cast'], 'Cast', null, ['shell', 'player'], 'utility', 'replace', false],
  ['community', 'extended', ['/community/:id'], 'Community', null, ['shell', 'discovery'], 'catalog-grid', 'replace', false],
  ['syncplay', 'extended', ['/syncplay'], 'SyncPlay', null, ['shell', 'live'], 'utility', 'replace', false],
  ['live-countdown', 'extended', ['/live-countdown/:id'], 'Live Countdown', null, ['shell', 'live'], 'utility', 'replace', false],
  ['end-slate', 'extended', ['/end-slate'], 'Up Next', null, ['shell', 'account'], 'utility', 'replace', false],
  ['auth', 'extended', ['/auth'], 'Sign In', null, ['shell', 'account'], 'utility', 'replace', false],
  ['profile-customize', 'extended', ['/profile-customize'], 'Customize Profile', null, ['shell', 'account'], 'utility', 'replace', false],
  ['plans', 'extended', ['/plans'], 'Plans', null, ['shell', 'account'], 'utility', 'replace', false],
  ['onboarding', 'extended', ['/onboarding'], 'Onboarding', null, ['shell', 'account'], 'utility', 'replace', false],
  ['migration', 'extended', ['/migration'], 'Migration', null, ['shell', 'account'], 'utility', 'replace', false],
  ['soft-register', 'extended', ['/soft-register'], 'Register', null, ['shell', 'account'], 'utility', 'replace', false],
  ['tos', 'extended', ['/tos'], 'Terms of Service', null, ['shell', 'account'], 'utility', 'replace', false],
  ['servers', 'extended', ['/servers'], 'Servers', null, ['shell', 'account'], 'utility', 'replace', false],
  ['admin', 'extended', ['/admin'], 'Admin', null, ['shell', 'admin'], 'utility', 'replace', false],
  ['wizard', 'extended', ['/wizard'], 'Setup Wizard', null, ['shell', 'admin'], 'utility', 'replace', false],
  ['metadata', 'extended', ['/metadata/:id'], 'Metadata', null, ['shell', 'account'], 'utility', 'replace', false],
  ['force-update', 'extended', ['/force-update'], 'Update Required', null, ['shell', 'account'], 'utility', 'replace', false],
  ['session-expired', 'extended', ['/session-expired'], 'Session Expired', null, ['shell', 'account'], 'utility', 'replace', false],
  ['error', 'extended', ['/error'], 'Error', null, ['shell', 'account'], 'utility', 'replace', false],
];

const buildManifest = (): Readonly<Record<AppViewId, RouteDescriptor>> => {
  const map: Record<string, RouteDescriptor> = {};
  for (const row of ROWS) map[row[0]] = toDescriptor(row);
  const holder: object = { map };
  return Object.freeze(Reflect.get(holder, 'map'));
};

/** Compile-time-exhaustive manifest of all 39 canonical OpenClient route views. */
export const APP_ROUTE_MANIFEST: Readonly<Record<AppViewId, RouteDescriptor>> = /*#__PURE__*/ buildManifest();

/** Type guard checking whether an arbitrary string is a canonical `AppViewId`. */
export const isAppViewId = (value: string | undefined): value is AppViewId =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(APP_ROUTE_MANIFEST, value);

const buildViewComponentGroups = (): Readonly<Record<AppViewId, readonly ComponentGroupId[]>> => {
  const map: Record<string, readonly ComponentGroupId[]> = {};
  for (const entry of Object.values(APP_ROUTE_MANIFEST)) map[entry.id] = entry.componentGroups;
  const holder: object = { map };
  return Object.freeze(Reflect.get(holder, 'map'));
};

/** Map from every `AppViewId` to its minimal lazy-loaded component groups, derived mechanically from `APP_ROUTE_MANIFEST`. */
export const VIEW_COMPONENT_GROUPS: Readonly<Record<AppViewId, readonly ComponentGroupId[]>> = /*#__PURE__*/ buildViewComponentGroups();

/** Returns true when `view` requires the lazy playback engine (Shaka/HTML5 driver + media-core). */
export const needsPlaybackEngine = (view: string | undefined): boolean =>
  isAppViewId(view) ? APP_ROUTE_MANIFEST[view].needsPlaybackEngine : false;
