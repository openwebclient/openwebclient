import { SBC_Z_INDEX } from '@openwebclient/ui-tokens';

/** Centered modal styles for `<sbc-step-flow-modal>` using standard CSS variables. */
export const STEP_FLOW_STYLES =
  `:host{display:none;pointer-events:none;font-family:var(--sbc-font-sans)}` +
  `:host([open]){display:grid;pointer-events:auto;position:fixed;inset:0;z-index:${SBC_Z_INDEX.OVERLAY_PANEL};place-items:center;padding:1rem}` +
  `.backdrop{position:fixed;inset:0;z-index:${SBC_Z_INDEX.OVERLAY_BACKDROP};background:rgba(4,5,9,.76);backdrop-filter:blur(8px)}` +
  `.dialog{position:relative;z-index:${SBC_Z_INDEX.OVERLAY_PANEL};width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 32px);overflow-y:auto;background:var(--sbc-surface);border:1px solid var(--sbc-border-strong);border-radius:var(--sbc-radius-lg);box-shadow:0 24px 64px rgba(0,0,0,.68);color:var(--sbc-text);padding:1.15rem 1.25rem 1.3rem;box-sizing:border-box}` +
  `.top-bar{display:flex;align-items:center;justify-content:space-between;gap:.6rem;margin-bottom:.85rem}` +
  `.icon-btn{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 .55rem;border-radius:var(--sbc-radius-sm);border:1px solid var(--sbc-border);background:var(--sbc-tint-subtle);color:var(--sbc-text);font:700 .88rem inherit;cursor:pointer}` +
  `.icon-btn:hover,.icon-btn:focus-visible{background:var(--sbc-tint-hover);border-color:var(--sbc-border-accent);outline:none}` +
  `.step-pill{font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--sbc-text-muted)}` +
  `h2{margin:0 0 .35rem;font-size:1.18rem;font-weight:800}` +
  `.subtitle{margin:0 0 .95rem;font-size:.86rem;color:var(--sbc-text-secondary);line-height:1.45}` +
  `.error-banner{margin-bottom:.85rem;padding:.65rem .78rem;border-radius:var(--sbc-radius-sm);background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.42);color:#fca5a5;font-size:.84rem;line-height:1.35}` +
  `.field{margin-bottom:.8rem}` +
  `label{display:block;font-size:.78rem;font-weight:600;color:var(--sbc-text-secondary);margin-bottom:.32rem}` +
  `input,select{width:100%;box-sizing:border-box;padding:.62rem .75rem;border-radius:var(--sbc-radius-sm);border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-deep);color:var(--sbc-text);font-family:inherit;font-size:.9rem}` +
  `input:focus,select:focus{outline:2px solid var(--sbc-border-accent);outline-offset:1px}` +
  `.readonly-box{padding:.65rem .78rem;border-radius:var(--sbc-radius-sm);background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);font:700 1.05rem var(--sbc-font-mono,monospace);letter-spacing:.08em;text-align:center}` +
  `.primary-btn{width:100%;margin-top:.35rem;padding:.68rem 1rem;border-radius:var(--sbc-radius-sm);border:none;background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);font:700 .92rem inherit;cursor:pointer}` +
  `.primary-btn:hover:not(:disabled){background:var(--sbc-primary-hover, var(--sbc-primary, #ff2330))}` +
  `.primary-btn:disabled{opacity:.65;cursor:wait}`;
