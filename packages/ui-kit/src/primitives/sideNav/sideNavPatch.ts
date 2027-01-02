import type { SideNavBrandConfig, SideNavItem, SideNavProfileConfig, SideNavUtilityState } from './sideNavMarkup.ts';

/** Shallow equality check for navigation item lists to skip no-op Shadow DOM rebuilds. */
export const areNavItemsEqual = (
  a: ReadonlyArray<SideNavItem> | null,
  b: ReadonlyArray<SideNavItem> | null,
): boolean => {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;

  for (let i = 0; i < a.length; i += 1) {
    if (a[i]?.path !== b[i]?.path || a[i]?.label !== b[i]?.label || a[i]?.iconSvg !== b[i]?.iconSvg) return false;
  }
  return true;
};

/** Shallow equality check for `SideNavUtilityState` snapshots. */
export const areUtilityStatesEqual = (
  a: SideNavUtilityState | null,
  b: SideNavUtilityState | null,
): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;

  return (
    Boolean(a.enabled) === Boolean(b.enabled) &&
    a.themeMode === b.themeMode &&
    Boolean(a.inspectorOpen) === Boolean(b.inspectorOpen) &&
    Boolean(a.devToolsOpen) === Boolean(b.devToolsOpen)
  );
};

/** Shallow equality check for `SideNavProfileConfig` snapshots. */
export const areProfilesEqual = (
  a: SideNavProfileConfig | null,
  b: SideNavProfileConfig | null,
): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;

  return a.label === b.label && a.initials === b.initials && a.path === b.path;
};

/** Shallow equality check for `SideNavBrandConfig` overrides. */
export const areBrandsEqual = (
  a: SideNavBrandConfig | null,
  b: SideNavBrandConfig | null,
): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;

  return (
    a.label === b.label &&
    a.badge === b.badge &&
    a.tagline === b.tagline &&
    a.href === b.href &&
    a.svg === b.svg &&
    Boolean(a.hideBrand) === Boolean(b.hideBrand)
  );
};

/**
 * Updates `.active`, `aria-current`, `.mobile-active-pill`, and `.more-toggle` in place
 * without replacing `<button>` DOM nodes so `:hover` and active pointer clicks never drop.
 */
export const patchSideNavActivePath = (
  root: ShadowRoot | null | undefined,
  items: ReadonlyArray<SideNavItem>,
  activePath: string,
  overflowStartIndex: number,
): boolean => {
  if (!root || !root.querySelector('nav')) return false;

  const buttons = root.querySelectorAll('button[data-path]');
  if (!buttons || buttons.length === 0) return false;

  buttons.forEach((btn) => {
    const isActive = btn.getAttribute('data-path') === activePath;
    btn.classList?.toggle('active', isActive);
    btn.setAttribute('aria-current', isActive ? 'page' : 'false');
  });

  const pill = root.querySelector('.mobile-active-pill');
  if (pill) {
    const activeItem = items.find((item) => item.path === activePath) ?? items[0];
    pill.textContent = activeItem?.label ?? 'Home';
  }

  const moreToggle = root.querySelector('.more-toggle');
  if (moreToggle) {
    const overflowActive = items.slice(overflowStartIndex).some((item) => item.path === activePath);
    moreToggle.classList?.toggle('active', overflowActive);
  }

  return true;
};
