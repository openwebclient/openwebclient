import { SBC_BREAKPOINTS } from '@openwebclient/ui-tokens/constants';

/** Cinema stylesheet for `<sbc-content-details>` with breadcrumbs, artwork, seasons, live schedules & collection grids. */
export const CONTENT_DETAILS_STYLES = `
.panel{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));border-radius:var(--sbc-radius-lg,14px);overflow:hidden;color:var(--sbc-text,#f5f7fa);font-family:var(--sbc-font-sans,system-ui,sans-serif);box-shadow:var(--sbc-hero-shadow,0 22px 54px rgba(0,0,0,.72))}
.breadcrumbs{display:flex;align-items:center;flex-wrap:wrap;gap:.35rem;padding:.72rem 1.45rem;background:var(--sbc-surface-deep,#08090d);border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08));font-size:.8rem}
.crumb-btn{padding:.22rem .48rem;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--sbc-text-secondary,#cbd2dc);font-size:.8rem;font-weight:600;cursor:pointer}
.crumb-btn:hover,.crumb-btn:focus-visible{color:var(--sbc-text,#fff);background:var(--sbc-tint-subtle,rgba(255,255,255,.08))}
.crumb-sep{color:var(--sbc-text-muted,#8b93a4)}
.crumb-current{color:var(--sbc-text,#f5f7fa);font-weight:700}
.hero-band{position:relative;display:grid;grid-template-columns:auto 1fr;gap:1.25rem;padding:1.45rem;background:linear-gradient(130deg,rgba(14,16,23,.94),rgba(8,9,13,.96));background-size:cover;background-position:center}
.kind-badge{display:inline-block;margin-bottom:.45rem;padding:.18rem .56rem;border-radius:999px;background:rgba(229,9,20,.18);border:1px solid rgba(229,9,20,.45);color:var(--sbc-danger-text,#fca5a5);font:700 .68rem ui-monospace,monospace;letter-spacing:.08em}
.poster{width:140px;aspect-ratio:2/3;border-radius:var(--sbc-radius-md,10px);object-fit:cover;border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28)}
h2{margin:0 0 .35rem;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1.55rem;font-weight:800}
.sec-title{margin:0 0 .55rem;font-size:.9rem;font-weight:700;color:var(--sbc-text-secondary,#cbd2dc)}
.meta{color:var(--sbc-text-secondary,#cbd2dc);font-size:.85rem;font-weight:700;margin-bottom:.65rem}
p{color:var(--sbc-text-secondary,#cbd2dc);margin:0 0 1rem;font-size:.92rem;line-height:1.5}
.actions,.seasons{display:flex;flex-wrap:wrap;gap:.55rem}
.body{padding:1.15rem 1.45rem 1.45rem;display:grid;gap:1rem}
button{padding:.52rem .95rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);cursor:pointer;font-weight:700;font-size:.84rem}
button[aria-disabled=true]{opacity:.7}
button.primary,button.season-active{background:var(--sbc-cta-gradient,linear-gradient(180deg,#e50914,#c80710));color:var(--sbc-on-primary,#fff);border-color:transparent}
button:hover{border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px var(--sbc-border-hover, rgba(255,255,255,.8)))}
.ep-list{list-style:none;padding:0;margin:0;display:grid;gap:.55rem}
.ep-btn,.sched-row{width:100%;text-align:start;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.75rem;padding:.68rem .9rem;background:var(--sbc-surface-deep,#08090d);border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border,rgba(255,255,255,.08))}
.ep-num{font:700 .78rem ui-monospace,monospace;color:var(--sbc-text-secondary,#cbd2dc)}
.ep-meta{font-size:.78rem;color:var(--sbc-text-muted,#8b93a4)}
.ep-bar{grid-column:1/-1;height:3px;border-radius:999px;background:var(--sbc-tint-hover, rgba(255,255,255,.12));overflow:hidden}
.ep-bar-fill{height:100%;background:var(--sbc-primary,#e50914)}
.featured-ep-card{display:grid;grid-template-columns:220px 1fr;gap:1rem;align-items:center;padding:.95rem;border-radius:var(--sbc-radius-md,10px);background:var(--sbc-surface-deep,#08090d);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.18))}
.featured-ep-thumb{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:var(--sbc-radius-sm,6px);background:var(--sbc-surface-alt,#1b1e28)}
.featured-ep-body{display:grid;gap:.42rem;min-width:0}
.featured-ep-kicker{font:700 .72rem ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--sbc-danger-text,#fca5a5)}
.featured-ep-title{margin:0;font-size:1.05rem;font-weight:800;color:var(--sbc-text,#f5f7fa)}
.featured-ep-synopsis{margin:0;font-size:.84rem;color:var(--sbc-text-secondary,#cbd2dc);line-height:1.42}
.featured-ep-cta{justify-self:start;min-height:44px}
.collection-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:.85rem}
.collection-card{display:flex;flex-direction:column;padding:0;overflow:hidden;text-align:start;border-radius:var(--sbc-radius-md,10px);background:var(--sbc-surface-deep,#08090d)}
.col-thumb{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:var(--sbc-surface-alt,#1b1e28)}
.col-fallback{display:grid;place-items:center;font:700 .78rem ui-monospace,monospace;color:var(--sbc-text-muted,#8b93a4)}
.col-body{padding:.65rem .78rem;display:grid;gap:.2rem}
.col-meta{font-size:.75rem;color:var(--sbc-text-muted,#8b93a4);font-weight:500}
@media (max-width:${SBC_BREAKPOINTS.MOBILE}px){.hero-band,.featured-ep-card{grid-template-columns:1fr}.poster{width:110px}}
`;
