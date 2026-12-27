import { isObjectLike, readRecordString, type ClientRouter, type SbcContentDetails } from '#src/index.js';
import type { WorkbenchActionFeedback } from './actionFeedback.ts';
import type { WorkbenchSampleItem } from '../sampleItems.ts';

/** Runtime dependencies for active-season selection in details views. */
export interface SeasonActionDeps {
  readonly router: ClientRouter;
  readonly feedback: WorkbenchActionFeedback;
  readonly detailsEl: SbcContentDetails | null;
  readonly libraryDetailsEl: SbcContentDetails | null;
  readonly getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
}

/** Season selection action plus per-item active-season reader passed into view rendering. */
export interface SeasonActions {
  selectSeason: (itemId: string, seasonId: string) => void;
  getActiveSeasonId: (itemId: string) => string | undefined;
  clearSeasons: () => void;
}

/** Creates per-item season state and an in-place details update handler. */
export function createSeasonActions(deps: SeasonActionDeps): SeasonActions {
  const activeSeasonByItemId = new Map<string, string>();

  function selectSeason(itemId: string, seasonId: string): void {
    const target = deps.getActiveItems().find((item) => item.id === itemId);
    if (!target) return;

    const route = deps.router.getCurrent().path;
    const targetEl = route.startsWith('/library/') ? deps.libraryDetailsEl : deps.detailsEl;
    if (!targetEl?.selectSeason(seasonId)) return;

    activeSeasonByItemId.set(itemId, seasonId);
    const rawSeasons: unknown = target['seasons'];
    const matched = Array.isArray(rawSeasons)
      ? rawSeasons.find((entry) => isObjectLike(entry) && readRecordString(entry, 'id') === seasonId)
      : undefined;
    const title = isObjectLike(matched) ? readRecordString(matched, 'title') || seasonId : seasonId;
    deps.feedback.announce(`Showing season: ${title}`);
  }

  return {
    selectSeason,
    getActiveSeasonId: (itemId) => activeSeasonByItemId.get(itemId),
    clearSeasons: () => { activeSeasonByItemId.clear(); },
  };
}
