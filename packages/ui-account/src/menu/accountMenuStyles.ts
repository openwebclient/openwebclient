import { SBC_Z_INDEX } from '@openwebclient/ui-tokens';

/** Compact popover styles for `<sbc-account-menu>` using standard CSS variables. */
export const ACCOUNT_MENU_STYLES =
  `:host{display:none;pointer-events:none;font-family:var(--sbc-font-sans)}` +
  `:host([open]){display:block;pointer-events:auto;position:fixed;top:58px;right:16px;z-index:${SBC_Z_INDEX.OVERLAY_PANEL}}` +
  `.menu{width:min(300px,calc(100vw - 24px));background:var(--sbc-surface-glass);border:1px solid var(--sbc-border-strong);border-radius:var(--sbc-radius-md);box-shadow:0 20px 48px rgba(0,0,0,.58);backdrop-filter:blur(18px) saturate(140%);color:var(--sbc-text);overflow:hidden}` +
  `.header{display:flex;align-items:center;gap:.72rem;padding:.85rem .95rem;border-bottom:1px solid var(--sbc-border)}` +
  `.avatar{width:38px;height:38px;border-radius:999px;background:var(--sbc-surface-alt);border:1px solid var(--sbc-border);display:grid;place-items:center;font-size:.78rem;font-weight:800;flex-shrink:0}` +
  `.identity{min-width:0;flex:1}.name-row{display:flex;align-items:center;gap:.4rem}` +
  `.name{font-size:.92rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` +
  `.badge{font-size:.65rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;padding:.12rem .4rem;border-radius:999px;background:rgba(245,158,11,.18);color:#fbbf24}` +
  `.subtitle{font-size:.76rem;color:var(--sbc-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:.12rem}` +
  `.section{padding:.55rem .6rem;border-bottom:1px solid var(--sbc-border)}` +
  `.section-label{font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--sbc-text-muted);padding:.2rem .4rem .35rem}` +
  `button[role="menuitem"]{width:100%;display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.52rem .65rem;border-radius:var(--sbc-radius-sm);border:1px solid transparent;background:transparent;color:var(--sbc-text);font:500 .84rem inherit;text-align:start;cursor:pointer}` +
  `button[role="menuitem"]:hover,button[role="menuitem"]:focus-visible{background:var(--sbc-tint-hover);border-color:var(--sbc-border);outline:none}` +
  `button.primary-cta{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);font-weight:700;justify-content:center}` +
  `button.primary-cta:hover,button.primary-cta:focus-visible{background:var(--sbc-primary-hover, var(--sbc-primary, #ff2330));border-color:var(--sbc-border-strong)}` +
  `.active-dot{width:7px;height:7px;border-radius:999px;background:var(--sbc-accent)}` +
  `.footer{padding:.5rem .9rem;display:flex;align-items:center;justify-content:space-between;font-size:.72rem;color:var(--sbc-text-muted)}`;
