import { SBC_Z_INDEX } from '@openwebclient/ui-tokens';

/** Compact popover styles for `<sbc-account-menu>` using standard CSS variables and rgba fallbacks. */
export const ACCOUNT_MENU_STYLES = `
:host {
  display: none;
  position: fixed;
  top: 58px;
  right: 16px;
  z-index: ${SBC_Z_INDEX.MODAL};
  font-family: var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
}
:host([open]) {
  display: block;
}
.menu {
  width: min(300px, calc(100vw - 24px));
  background: var(--sbc-surface-glass, rgba(16, 18, 26, 0.96));
  border: 1px solid var(--sbc-border-strong, rgba(255, 255, 255, 0.14));
  border-radius: var(--sbc-radius-md, 14px);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.58);
  backdrop-filter: blur(18px) saturate(140%);
  color: var(--sbc-text, #f5f7fa);
  overflow: hidden;
}
.header {
  display: flex;
  align-items: center;
  gap: 0.72rem;
  padding: 0.85rem 0.95rem;
  border-bottom: 1px solid var(--sbc-border, rgba(255, 255, 255, 0.1));
}
.avatar {
  width: 38px;
  height: 38px;
  border-radius: 999px;
  background: var(--sbc-surface-alt, rgba(255, 255, 255, 0.12));
  border: 1px solid var(--sbc-border, rgba(255, 255, 255, 0.16));
  display: grid;
  place-items: center;
  font-size: 0.78rem;
  font-weight: 800;
  flex-shrink: 0;
}
.identity {
  min-width: 0;
  flex: 1;
}
.name-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.name {
  font-size: 0.92rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.badge {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.12rem 0.4rem;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.18);
  color: #fbbf24;
}
.subtitle {
  font-size: 0.76rem;
  color: var(--sbc-text-muted, #94a3b8);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 0.12rem;
}
.section {
  padding: 0.55rem 0.6rem;
  border-bottom: 1px solid var(--sbc-border, rgba(255, 255, 255, 0.08));
}
.section-label {
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--sbc-text-muted, #94a3b8);
  padding: 0.2rem 0.4rem 0.35rem;
}
button[role="menuitem"] {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.52rem 0.65rem;
  border-radius: var(--sbc-radius-sm, 8px);
  border: 1px solid transparent;
  background: transparent;
  color: var(--sbc-text, #f5f7fa);
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 500;
  text-align: start;
  cursor: pointer;
}
button[role="menuitem"]:hover,
button[role="menuitem"]:focus-visible {
  background: var(--sbc-tint-hover, rgba(255, 255, 255, 0.1));
  border-color: var(--sbc-border, rgba(255, 255, 255, 0.16));
  outline: none;
}
button.primary-cta {
  background: var(--sbc-primary, #e50914);
  color: var(--sbc-on-primary, #ffffff);
  font-weight: 700;
  justify-content: center;
}
button.primary-cta:hover,
button.primary-cta:focus-visible {
  background: var(--sbc-primary-strong, #b91c1c);
  border-color: rgba(255, 255, 255, 0.24);
}
.active-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--sbc-accent, #22c55e);
}
.footer {
  padding: 0.5rem 0.9rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.72rem;
  color: var(--sbc-text-muted, #94a3b8);
}
`;
