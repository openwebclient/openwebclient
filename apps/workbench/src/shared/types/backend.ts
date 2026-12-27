import type { ProfileRecord } from '#src/index.js';
import type { WorkbenchSampleItem } from './catalog.ts';

/** Resolved catalog, profile, and metadata snapshot loaded from the active workbench DI backend. */
export interface WorkbenchBackendSnapshot {
  readonly flavor: 'jellyfin' | 'ott';
  readonly backendId: string;
  readonly label: string;
  readonly items: ReadonlyArray<WorkbenchSampleItem>;
  readonly profiles: ReadonlyArray<ProfileRecord>;
  readonly capabilitiesSummary: string;
}
