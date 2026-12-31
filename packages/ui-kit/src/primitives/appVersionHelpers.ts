import { escapeHtml, parseJsonRecord, readRecordString } from '../domUtils.ts';

/** Closed-world live version check status for `<sbc-app-version>`. */
export const VERSION_CHECK_STATUS = /*#__PURE__*/ Object.freeze({
  IDLE: 'idle',
  CHECKING: 'checking',
  UP_TO_DATE: 'up-to-date',
  UPDATE_AVAILABLE: 'update-available',
  ERROR: 'error',
} as const);

/** Union of valid `<sbc-app-version>` live check statuses. */
export type VersionCheckStatus = (typeof VERSION_CHECK_STATUS)[keyof typeof VERSION_CHECK_STATUS];

const VERSION_CHECK_STATUS_SET: ReadonlySet<string> = new Set(Object.values(VERSION_CHECK_STATUS));

/** Runtime type guard for `VersionCheckStatus`. */
export const isVersionCheckStatus = (value: unknown): value is VersionCheckStatus =>
  typeof value === 'string' && VERSION_CHECK_STATUS_SET.has(value);

/** Parsed build provenance fields from `version.json`. */
export interface VersionManifestInfo {
  readonly releaseId: string;
  readonly commitSha: string;
  readonly shortSha: string;
  readonly ref: string;
  readonly builtAt: string;
}

/** Parses raw `version.json` text into a structured `VersionManifestInfo`, or `null` on invalid JSON. */
export const parseVersionManifest = (raw: string | null): VersionManifestInfo | null => {
  if (!raw) return null;
  const record = parseJsonRecord(raw);
  if (!record) return null;

  const releaseId = readRecordString(record, 'releaseId') || 'dev';
  const commitSha = readRecordString(record, 'commitSha') || '';
  const ref = readRecordString(record, 'ref') || 'local';
  const builtAt = readRecordString(record, 'builtAt') || '';

  return {
    releaseId,
    commitSha,
    shortSha: commitSha.slice(0, 8),
    ref,
    builtAt,
  };
};

/** Formats an ISO timestamp concisely in UTC for display in `<sbc-app-version>`. */
export const formatBuiltAtLabel = (builtAt: string): string => {
  if (!builtAt) return '';
  const ms = Date.parse(builtAt);
  if (Number.isNaN(ms)) return builtAt;
  return `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
};

/** Formats the primary build provenance badge text. */
export const formatVersionSummary = (manifest: VersionManifestInfo | null, loaded: boolean): string => {
  if (!loaded) return 'Build provenance pending';
  if (!manifest) return 'Local development build';
  const base = `${manifest.releaseId} · ${manifest.shortSha} (${manifest.ref})`;
  const builtLabel = formatBuiltAtLabel(manifest.builtAt);
  return builtLabel ? `${base} · ${builtLabel}` : base;
};

/** Stylesheet for `<sbc-app-version>`. */
export const APP_VERSION_STYLES = [
  ':host{display:inline-flex;align-items:center;flex-wrap:wrap;gap:.45rem;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif)}',
  '.ver-wrap{display:inline-flex;align-items:center;flex-wrap:wrap;gap:.42rem}',
  '.ver-wrap>span:first-of-type{font:600 .74rem/1.3 var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;color:var(--sbc-text-secondary,#cbd2dc);background:var(--sbc-surface-alt,#1b1e28);border:1px solid var(--sbc-border,rgba(255,255,255,.1));border-radius:999px;padding:.25rem .65rem;display:inline-block}',
  '.ver-btn{min-height:28px;padding:.2rem .58rem;border-radius:999px;border:1px solid var(--sbc-border,rgba(255,255,255,.14));background:var(--sbc-tint-subtle,rgba(255,255,255,.06));color:var(--sbc-text,#f5f7fa);font-size:.72rem;font-weight:600;cursor:pointer;font-family:inherit;transition:background 140ms ease,border-color 140ms ease}',
  '.ver-btn:hover,.ver-btn:focus-visible{border-color:var(--sbc-border-accent,#fff);background:var(--sbc-tint-hover,rgba(255,255,255,.12));outline:none}',
  '.ver-btn[disabled]{opacity:.55;cursor:default}',
  '.ver-btn.ver-reload{border-color:var(--sbc-primary,#e50914);background:color-mix(in srgb,var(--sbc-primary,#e50914) 22%,transparent)}',
  '.ver-status{font-size:.72rem;font-weight:600;color:var(--sbc-text-muted,#8b93a4)}',
  '.ver-status[data-status="up-to-date"]{color:var(--sbc-success,#4ade80)}',
  '.ver-status[data-status="update-available"]{color:var(--sbc-warning,#fbbf24)}',
  '.ver-status[data-status="error"]{color:var(--sbc-danger,#f87171)}',
].join('');

/** Renders the status message text for a given `VersionCheckStatus`. */
export const renderVersionStatusText = (status: VersionCheckStatus, copied: boolean): string => {
  if (copied) return 'SHA copied';
  switch (status) {
    case VERSION_CHECK_STATUS.CHECKING:
      return 'Checking…';
    case VERSION_CHECK_STATUS.UP_TO_DATE:
      return 'Up to date';
    case VERSION_CHECK_STATUS.UPDATE_AVAILABLE:
      return 'New build available — Reload';
    case VERSION_CHECK_STATUS.ERROR:
      return 'Check failed';
    case VERSION_CHECK_STATUS.IDLE:
      return '';
  }
};

/** Renders the complete Shadow DOM markup for `<sbc-app-version>`. */
export const renderAppVersionMarkup = (state: {
  readonly manifest: VersionManifestInfo | null;
  readonly loaded: boolean;
  readonly status: VersionCheckStatus;
  readonly copied: boolean;
}): string => {
  const summary = formatVersionSummary(state.manifest, state.loaded);
  const sha = state.manifest?.commitSha ?? '';
  const statusText = renderVersionStatusText(state.status, state.copied);
  const checking = state.status === VERSION_CHECK_STATUS.CHECKING;
  const updateAvailable = state.status === VERSION_CHECK_STATUS.UPDATE_AVAILABLE;

  return `<style>${APP_VERSION_STYLES}</style><div class="ver-wrap"><span>${escapeHtml(summary)}</span>${
    sha ? `<button type="button" class="ver-btn" data-action="copy-sha" aria-label="Copy commit SHA ${escapeHtml(sha)}">Copy SHA</button>` : ''
  }<button type="button" class="ver-btn" data-action="check-latest"${checking ? ' disabled' : ''}>Check latest</button>${
    updateAvailable ? '<button type="button" class="ver-btn ver-reload" data-action="reload">Reload</button>' : ''
  }${statusText ? `<span class="ver-status" data-status="${escapeHtml(state.status)}" role="status" aria-live="polite">${escapeHtml(statusText)}</span>` : ''}</div>`;
};
