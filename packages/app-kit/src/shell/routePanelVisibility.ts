import type { RoutePanelElementLike } from '../views/routeLayoutSync.ts';

/** Updates `<main data-active-view>` and toggles `.active` / `hidden` across route panels without pulling route copy metadata. */
export const applyRoutePanelVisibility = (
  mainEl: { setAttribute(name: string, value: string): void } | null | undefined,
  routeId: string,
  panels?: ReadonlyArray<RoutePanelElementLike>,
): void => {
  mainEl?.setAttribute('data-active-view', routeId);
  if (!panels) return;
  for (const panel of panels) {
    const isActive = panel.dataset['panel'] === routeId;
    panel.classList.toggle('active', isActive);
    panel.hidden = !isActive;
  }
};
