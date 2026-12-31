/** Cinema stylesheet for `<sbc-server-switcher>` with Jellyfin Auth, Stepped State, & Error Banners. */
export const SERVER_SWITCHER_STYLES =
  `[hidden]{display:none!important}` +
  `.box{background:var(--sbc-surface);border:1px solid var(--sbc-border-strong);border-radius:var(--sbc-radius-lg);padding:1.25rem;max-width:680px;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:1rem}` +
  `.step-header{display:grid;gap:.55rem;background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);border-radius:var(--sbc-radius-md);padding:.75rem .95rem}` +
  `.step-bar{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center}` +
  `.step-pill{font-size:.74rem;font-weight:700;padding:.24rem .55rem;border-radius:999px;border:1px solid var(--sbc-border);color:var(--sbc-text-muted);background:var(--sbc-surface-alt)}` +
  `.step-pill[data-step-state="active"]{border-color:var(--sbc-primary);color:var(--sbc-on-primary,#fff);background:var(--sbc-primary)}` +
  `.step-pill[data-step-state="done"]{border-color:rgba(70,211,105,.45);color:#7cf29c;background:rgba(70,211,105,.12)}` +
  `.status-row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:space-between;font-size:.78rem}` +
  `.badge{display:inline-flex;align-items:center;gap:.35rem;padding:.2rem .55rem;border-radius:6px;background:var(--sbc-surface-alt);color:var(--sbc-text-secondary);border:1px solid var(--sbc-border)}` +
  `.error-banner{display:grid;gap:.4rem;padding:.8rem .95rem;border-radius:var(--sbc-radius-md);border:1px solid rgba(229,9,20,.55);background:rgba(229,9,20,.12);color:var(--sbc-text)}` +
  `.error-banner[data-severity="warn"]{border-color:rgba(245,180,0,.55);background:rgba(245,180,0,.12)}` +
  `.error-head{display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap}` +
  `.error-code{font:700 .74rem/1 ui-monospace,monospace;padding:.18rem .45rem;border-radius:4px;background:rgba(0,0,0,.35);color:#ff8b92}` +
  `.error-banner[data-severity="warn"] .error-code{color:#ffd666}` +
  `.error-title{font-weight:700;font-size:.88rem}.error-msg{font-size:.82rem;color:var(--sbc-text-secondary)}` +
  `.error-hint{font-size:.78rem;color:var(--sbc-highlight);background:rgba(0,0,0,.22);padding:.4rem .6rem;border-radius:6px}` +
  `.section{background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);border-radius:var(--sbc-radius-md);padding:.95rem 1rem;display:grid;gap:.65rem}` +
  `h3{margin:0;font-size:.96rem;color:var(--sbc-text)}` +
  `.row{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;background:var(--sbc-surface-alt);padding:.62rem .8rem;border-radius:var(--sbc-radius-sm)}` +
  `.muted{color:var(--sbc-text-muted);font-size:.8rem}` +
  `.status{font-size:.82rem;color:var(--sbc-text-secondary);padding:.45rem .72rem;border-radius:8px;background:var(--sbc-tint-subtle);border:1px solid var(--sbc-border)}` +
  `.qc-code{font:900 1.85rem/1 ui-monospace,monospace;letter-spacing:.28em;color:var(--sbc-primary);padding:.55rem .9rem;border-radius:10px;background:var(--sbc-tint-subtle);border:1px dashed var(--sbc-border-strong);text-align:center}` +
  `form,.btn-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}` +
  `input{flex:1;min-width:170px;padding:.5rem .75rem;border-radius:var(--sbc-radius-sm);border:1px solid var(--sbc-border);background:var(--sbc-surface);color:var(--sbc-text);font-size:.85rem}` +
  `button{padding:.48rem .84rem;border-radius:var(--sbc-radius-sm);border:1px solid var(--sbc-border);background:var(--sbc-surface-alt);color:var(--sbc-text);font-weight:700;font-size:.82rem;cursor:pointer}` +
  `button.primary{background:var(--sbc-cta-gradient);color:var(--sbc-on-primary,#fff);border-color:transparent}` +
  `button.danger{background:var(--sbc-danger);color:var(--sbc-on-primary,#fff);border-color:transparent}` +
  `button[disabled]{opacity:.55;cursor:not-allowed}`;
