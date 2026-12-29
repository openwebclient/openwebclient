import type { SbcContentDetails, SbcHero } from '@openwebclient/ui-catalog';
import type { SbcLiveTvGuide } from '@openwebclient/ui-player-chrome';

/** Workbench DOM elements updated directly by action handlers for busy and season state. */
export interface WorkbenchActionElements {
  readonly heroEl: SbcHero | null;
  readonly detailsEl: SbcContentDetails | null;
  readonly libraryDetailsEl: SbcContentDetails | null;
  readonly liveTvGuideEl: SbcLiveTvGuide | null;
  readonly playerHeadingEl: HTMLElement | null;
}
