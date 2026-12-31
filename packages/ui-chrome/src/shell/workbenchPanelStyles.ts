/**
 * Shared workbench panel, route-slot, and comics-hub card CSS lifted from
 * `apps/workbench/index.html` into `@openwebclient/ui-chrome/shell`.
 */
export const WORKBENCH_PANEL_STYLES = [
  `#openclient-view-host:not([data-panel="home"]){display:flex;flex-direction:column;gap:1.25rem;min-width:0;max-width:100%;padding:1.5rem var(--sbc-slot-x,2.25rem) 3rem}`,
  `#openclient-view-host[data-panel="home"]{display:flex;flex-direction:column;gap:0;min-width:0;max-width:100%}`,
  `.capability-strip{display:none;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.6rem;padding:.55rem .9rem;border-radius:var(--sbc-radius-md,10px);background:var(--sbc-tint-subtle,color-mix(in srgb,currentColor 3%,transparent));border:1px solid var(--sbc-border,rgba(255,255,255,.08));font-size:.78rem;font-weight:600;color:var(--sbc-text-muted,#8b93a4)}`,
  `.downloads-slot{margin-bottom:1rem}`,
  `.downloads-slot[hidden]{display:none}`,
  `.player-panel-actions{display:flex;justify-content:flex-end;margin:0 0 .75rem;gap:.5rem}`,
  `.player-header{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;flex-wrap:wrap}`,
  `.player-header-copy{min-width:0;flex:1 1 280px}`,
  `#btn-episodes-drawer[hidden]{display:none}`,
  `.filter-row{display:flex;flex-wrap:wrap;gap:.5rem}`,
  `.sbc-empty-card,.empty-card{padding:1.25rem;border-radius:var(--sbc-radius-md,14px);border:1px dashed var(--sbc-border-strong,rgba(255,42,133,.5));background:var(--sbc-surface,#170d30);color:var(--sbc-text-secondary,#f3d9ff);display:grid;gap:.5rem}`,
  `.empty-card{padding:2rem;text-align:center}`,
  `.comics-series-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:1.1rem;margin-top:.75rem}`,
  `.comic-series-card{display:flex;flex-direction:column;background:var(--sbc-surface,#161124);border:1px solid var(--sbc-border,rgba(255,255,255,.12));border-radius:12px;overflow:hidden;transition:transform .16s ease,border-color .16s ease}`,
  `.comic-series-card:hover{transform:translateY(-2px);border-color:var(--sbc-accent,#e11d48)}`,
  `.comic-cover-link{position:relative;display:block;aspect-ratio:3 / 4;background:#09090b;overflow:hidden}`,
  `.comic-cover-img{width:100%;height:100%;object-fit:cover;display:block}`,
  `.comic-dir-badge{position:absolute;top:.65rem;right:.65rem;padding:.22rem .55rem;border-radius:999px;background:rgba(9,9,11,.86);color:#fafafa;font-size:.72rem;font-weight:700;letter-spacing:.04em;border:1px solid var(--sbc-border-strong,color-mix(in srgb,#ffffff 20%,transparent))}`,
  `.comic-card-body{display:grid;gap:.45rem;padding:.9rem;flex:1}`,
  `.comic-card-body h3{margin:0;font-size:1.02rem}`,
  `.comic-card-body h3 a{display:inline-flex;align-items:center;min-height:44px;color:inherit;text-decoration:none}`,
  `.comic-meta,.comic-attribution{margin:0;font-size:.8rem;color:var(--sbc-text-muted,#c5a8e6)}`,
  `.comic-card-actions{display:flex;flex-wrap:wrap;gap:.45rem;margin-top:auto;padding-top:.35rem}`,
  `.workbench-version-bar{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:.5rem;margin:0 0 1rem;padding:.65rem 0;border-top:1px solid var(--sbc-border,rgba(255,255,255,.08))}`,
].join('\n');
