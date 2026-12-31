import { SBC_Z_INDEX } from '@openwebclient/ui-tokens';

/** Centered modal styles for `<sbc-step-flow-modal>` using standard CSS variables and rgba fallbacks. */
export const STEP_FLOW_STYLES = `
:host {
  display: none;
  position: fixed;
  inset: 0;
  z-index: ${SBC_Z_INDEX.MODAL};
  place-items: center;
  padding: 1rem;
  font-family: var(--sbc-font-sans, system-ui, -apple-system, sans-serif);
}
:host([open]) {
  display: grid;
}
.backdrop {
  position: fixed;
  inset: 0;
  background: rgba(4, 5, 9, 0.76);
  backdrop-filter: blur(8px);
}
.dialog {
  position: relative;
  z-index: 1;
  width: min(440px, calc(100vw - 24px));
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  background: var(--sbc-surface, #14161d);
  border: 1px solid var(--sbc-border-strong, rgba(255, 255, 255, 0.16));
  border-radius: var(--sbc-radius-lg, 16px);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.68);
  color: var(--sbc-text, #f5f7fa);
  padding: 1.15rem 1.25rem 1.3rem;
  box-sizing: border-box;
}
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  margin-bottom: 0.85rem;
}
.icon-btn {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 34px; height: 34px; padding: 0 0.55rem;
  border-radius: var(--sbc-radius-sm, 8px);
  border: 1px solid var(--sbc-border, rgba(255, 255, 255, 0.14));
  background: var(--sbc-tint-subtle, rgba(255, 255, 255, 0.06));
  color: var(--sbc-text, #f5f7fa);
  font-family: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer;
}
.icon-btn:hover, .icon-btn:focus-visible {
  background: var(--sbc-tint-hover, rgba(255, 255, 255, 0.12));
  border-color: var(--sbc-border-accent, #ffffff); outline: none;
}
.step-pill {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--sbc-text-muted, #94a3b8);
}
h2 {
  margin: 0 0 0.35rem;
  font-size: 1.18rem;
  font-weight: 800;
}
.subtitle {
  margin: 0 0 0.95rem;
  font-size: 0.86rem;
  color: var(--sbc-text-secondary, #cbd2dc);
  line-height: 1.45;
}
.error-banner {
  margin-bottom: 0.85rem;
  padding: 0.65rem 0.78rem;
  border-radius: var(--sbc-radius-sm, 8px);
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.42);
  color: #fca5a5;
  font-size: 0.84rem;
  line-height: 1.35;
}
.field {
  margin-bottom: 0.8rem;
}
label {
  display: block;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--sbc-text-secondary, #cbd2dc);
  margin-bottom: 0.32rem;
}
input,
select {
  width: 100%;
  box-sizing: border-box;
  padding: 0.62rem 0.75rem;
  border-radius: var(--sbc-radius-sm, 8px);
  border: 1px solid var(--sbc-border-strong, rgba(255, 255, 255, 0.18));
  background: var(--sbc-surface-deep, #0b0c10);
  color: var(--sbc-text, #f5f7fa);
  font-family: inherit;
  font-size: 0.9rem;
}
input:focus,
select:focus {
  outline: 2px solid var(--sbc-border-accent, rgba(255, 255, 255, 0.65));
  outline-offset: 1px;
}
.readonly-box {
  padding: 0.65rem 0.78rem;
  border-radius: var(--sbc-radius-sm, 8px);
  background: var(--sbc-surface-deep, #0b0c10);
  border: 1px solid var(--sbc-border, rgba(255, 255, 255, 0.12));
  font-family: var(--sbc-font-mono, monospace);
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-align: center;
}
.primary-btn {
  width: 100%;
  margin-top: 0.35rem;
  padding: 0.68rem 1rem;
  border-radius: var(--sbc-radius-sm, 8px);
  border: none;
  background: var(--sbc-primary, #e50914);
  color: var(--sbc-on-primary, #ffffff);
  font-family: inherit;
  font-size: 0.92rem;
  font-weight: 700;
  cursor: pointer;
}
.primary-btn:hover:not(:disabled) {
  background: var(--sbc-primary-strong, #b91c1c);
}
.primary-btn:disabled {
  opacity: 0.65;
  cursor: wait;
}
`;
