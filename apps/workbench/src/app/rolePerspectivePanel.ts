import type { SbcPersonaLens } from '@openwebclient/ui-chrome';
import { getEventDetailRecord, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import {
  ROLE_PERSPECTIVES,
  isRolePerspectiveId,
  type RolePerspectiveEntry,
  type RolePerspectiveId,
  type RolePerspectiveMetric,
} from '../shared/data/rolePerspectiveData.ts';

export {
  ROLE_PERSPECTIVES,
  type RolePerspectiveEntry,
  type RolePerspectiveId,
  type RolePerspectiveMetric,
};

/** Optional lifecycle hooks accepted by `mountRolePerspectiveSwitcher`. */
export interface RolePerspectiveSwitcherOptions {
  readonly initialRole?: RolePerspectiveId;
  readonly onSelectRole?: (roleId: RolePerspectiveId) => void;
}

/** Imperative controller returned by `mountRolePerspectiveSwitcher`. */
export interface RolePerspectiveController {
  getActiveRole(): RolePerspectiveId;
  selectRole(roleId: RolePerspectiveId): boolean;
}

/** Binds the canonical `<sbc-persona-lens>` element to the Workbench 6-Role Stakeholder entries. */
export const mountRolePerspectiveSwitcher = (
  lensEl: SbcPersonaLens | null,
  options: RolePerspectiveSwitcherOptions = {},
): RolePerspectiveController => {
  let activeId: RolePerspectiveId = options.initialRole ?? 'designer';

  if (lensEl) {
    lensEl.entries = ROLE_PERSPECTIVES;
    lensEl.selectRole(activeId);
    lensEl.addEventListener('sbc-persona-change', (ev: Event) => {
      const roleId = readRecordString(getEventDetailRecord(ev), 'roleId');
      if (isRolePerspectiveId(roleId)) {
        activeId = roleId;
        options.onSelectRole?.(roleId);
      }
    });
  }

  return {
    getActiveRole: () => {
      const current = lensEl?.getActiveRole();
      return isRolePerspectiveId(current) ? current : activeId;
    },
    selectRole: (roleId) => {
      if (!isRolePerspectiveId(roleId)) return false;
      if (lensEl) return lensEl.selectRole(roleId);
      if (roleId === activeId) return false;
      activeId = roleId;
      options.onSelectRole?.(roleId);
      return true;
    },
  };
};
