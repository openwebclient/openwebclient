/** Stylesheet for `<sbc-recycler-rail>` virtualized catalog rail and cards. */
export const RECYCLER_RAIL_STYLES = `:host{display:block;max-width:100%}
section{font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);margin-top:1.5rem}
.row-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:.55rem;gap:.75rem}
h3{margin:0;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1.12rem;font-weight:700;color:var(--sbc-text,#f5f7fa);letter-spacing:-.015em}
.row-meta{display:inline-flex;align-items:center;gap:.55rem}
.count{font-size:.74rem;font-weight:600;color:var(--sbc-text-muted,#8b93a4);font-variant-numeric:tabular-nums}
.rail-controls{display:inline-flex;gap:.35rem}
.rail-nav{width:36px;height:36px;border-radius:999px;border:1px solid var(--sbc-border);background:var(--sbc-tint-subtle);color:var(--sbc-text-secondary,#cbd2dc);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background 140ms ease,color 140ms ease,border-color 140ms ease}
.rail-nav:hover,.rail-nav:focus-visible{background:var(--sbc-tint-hover);color:var(--sbc-on-primary,#fff);border-color:var(--sbc-border-hover);outline:none}
.rail-nav:disabled{opacity:.34;cursor:default}
.viewport{overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;overscroll-behavior-y:auto;height:224px;scrollbar-width:thin;touch-action:pan-x pan-y;padding-block:4px}
.viewport::-webkit-scrollbar{height:8px}
.viewport::-webkit-scrollbar-thumb{background:var(--sbc-border-hover);border-radius:999px}
.track{position:relative;height:100%}
.window{position:absolute;top:0;display:flex;gap:12px}
.card{width:calc(var(--rail-item-width) - 12px);height:204px;flex-shrink:0;position:relative;display:flex;flex-direction:column;padding:0;text-align:start;border-radius:var(--sbc-radius-md,10px);background:var(--sbc-surface-deep,#0e1017);border:1px solid var(--sbc-border);color:var(--sbc-text,#f5f7fa);overflow:hidden;cursor:pointer;box-shadow:var(--sbc-card-shadow);transition:transform var(--sbc-duration-base,220ms) var(--sbc-ease-spring,cubic-bezier(.22,1,.36,1)),border-color 140ms ease,box-shadow var(--sbc-duration-base,220ms) ease}
.card:focus-visible{border-color:var(--sbc-border-accent);outline:none;transform:translateY(-2px);box-shadow:var(--sbc-card-hover-shadow);z-index:2}
@media (hover:hover){.card:hover{border-color:var(--sbc-border-accent);transform:translateY(-2px);box-shadow:var(--sbc-card-hover-shadow);z-index:2}}
.thumb{position:relative;width:100%;height:124px;flex-shrink:0;overflow:hidden;background-color:var(--sbc-surface-deep,#0e1017);background-size:cover;background-position:center}
.thumb-img{display:block;width:100%;height:100%;object-fit:cover}
.badge{position:absolute;z-index:2;inset-inline-start:.5rem;top:.5rem;background:var(--sbc-surface-deep,#0e1017);color:var(--sbc-text,#f5f7fa);font-size:.62rem;font-weight:700;letter-spacing:.08em;padding:.14rem .42rem;border-radius:4px;border:1px solid var(--sbc-border);text-transform:uppercase}
.dur{position:absolute;z-index:2;inset-inline-end:.5rem;bottom:.5rem;background:var(--sbc-surface-deep,#0e1017);color:var(--sbc-text,#f5f7fa);font-size:.66rem;font-weight:700;font-variant-numeric:tabular-nums;padding:.14rem .42rem;border-radius:4px;border:1px solid var(--sbc-border)}
.info{flex:1;min-width:0;width:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;padding:.5rem .75rem;gap:.16rem;text-align:start}
.title{font-weight:700;font-size:.86rem;line-height:1.25;color:var(--sbc-text,#f5f7fa);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta{font-size:.72rem;color:var(--sbc-text-muted,#8b93a4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (prefers-reduced-motion:reduce){.card,.rail-nav{transition:none}.card:hover,.card:focus-visible{transform:none}}`;
