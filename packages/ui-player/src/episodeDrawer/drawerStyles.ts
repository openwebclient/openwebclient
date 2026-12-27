import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

/** Token-driven Shadow DOM stylesheet for `<sbc-episode-drawer>`. */
export const EPISODE_DRAWER_STYLES = `${SBC_INTERACTIVE_CSS}
@keyframes sbcDrawerIn{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
:host{display:contents;font-family:var(--sbc-font-sans,system-ui,-apple-system,sans-serif);color:var(--sbc-text,#f5f7fa)}
.drawer-backdrop{position:fixed;inset:0;z-index:var(--sbc-z-modal,50);background:rgba(4,5,9,.76);backdrop-filter:blur(10px);display:flex;justify-content:flex-end;align-items:stretch;overscroll-behavior:contain}
.drawer-panel{width:min(440px,100vw);max-width:100%;height:100%;background:var(--sbc-surface,#14161d);color:var(--sbc-text,#f5f7fa);border-left:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));box-shadow:var(--sbc-hero-shadow,0 28px 64px rgba(0,0,0,.78));display:flex;flex-direction:column;animation:sbcDrawerIn var(--sbc-duration-base,220ms) var(--sbc-ease-spring,cubic-bezier(.22,1,.36,1))}
.drawer-header{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding:1rem 1.15rem;border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08))}
.drawer-title{margin:0;font-family:var(--sbc-font-display,system-ui,sans-serif);font-size:1.05rem;font-weight:800;letter-spacing:-.01em;color:var(--sbc-text,#f5f7fa)}
.close-btn{min-width:var(--sbc-hit-target-min,40px);min-height:var(--sbc-hit-target-min,40px);padding:0 .7rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);font-size:1rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.season-bar{display:flex;align-items:center;gap:.6rem;padding:.7rem 1.15rem;border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08));background:var(--sbc-surface-deep,#08090d)}
.season-tabs{display:flex;align-items:center;gap:.45rem;overflow-x:auto;flex:1;min-width:0;padding:.15rem 0}
.season-tab{min-height:36px;padding:.38rem .78rem;border-radius:var(--sbc-radius-pill,999px);border:1px solid var(--sbc-border,rgba(255,255,255,.12));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text-secondary,#cbd2dc);font-size:.8rem;font-weight:700;white-space:nowrap;cursor:pointer}
.season-tab[aria-selected="true"]{background:var(--sbc-primary,#e50914);border-color:transparent;color:var(--sbc-on-primary,#fff)}
.season-select{min-height:36px;padding:.35rem .65rem;border-radius:var(--sbc-radius-sm,6px);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.18));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);font-size:.8rem;font-weight:600}
.drawer-body{flex:1;overflow-y:auto;padding:.9rem 1.15rem 1.25rem}
.episode-list{display:flex;flex-direction:column;gap:.6rem;list-style:none;margin:0;padding:0}
.episode-item{display:block}
.episode-btn{width:100%;text-align:start;display:grid;grid-template-columns:auto 1fr;gap:.75rem;align-items:center;padding:.68rem .78rem;border-radius:var(--sbc-radius-md,10px);border:1px solid var(--sbc-border,rgba(255,255,255,.1));background:var(--sbc-surface-alt,#1b1e28);color:var(--sbc-text,#f5f7fa);cursor:pointer}
.episode-btn:hover{background:var(--sbc-surface-elevated,#232734);border-color:var(--sbc-border-hover,rgba(255,255,255,.3))}
.episode-btn[aria-current="true"]{border-color:var(--sbc-primary,#e50914);background:var(--sbc-surface-elevated,#232734);box-shadow:inset 3px 0 0 var(--sbc-primary,#e50914)}
.close-btn:focus-visible,.season-tab:focus-visible,.season-select:focus-visible,.episode-btn:focus-visible{outline:none;border-color:var(--sbc-border-accent,#fff);box-shadow:var(--sbc-focus-glow,0 0 0 2px #fff,0 0 0 4.5px var(--sbc-primary,#e50914))}
.episode-thumb-wrap{position:relative;width:88px;aspect-ratio:16/9;border-radius:var(--sbc-radius-sm,6px);overflow:hidden;background:var(--sbc-surface-deep,#08090d);border:1px solid var(--sbc-border,rgba(255,255,255,.08));display:flex;align-items:center;justify-content:center}
.episode-thumb{width:100%;height:100%;object-fit:cover;display:block}
.episode-num{font-family:var(--sbc-font-mono,monospace);font-size:.76rem;font-weight:700;color:var(--sbc-text-secondary,#cbd2dc)}
.episode-meta{display:flex;flex-direction:column;gap:.24rem;min-width:0}
.episode-top{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.episode-heading{font-size:.88rem;font-weight:700;color:var(--sbc-text,#f5f7fa);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.episode-duration{font-size:.74rem;color:var(--sbc-text-muted,#8b93a4);flex-shrink:0}
.episode-active-badge{display:inline-flex;align-items:center;padding:.12rem .45rem;border-radius:var(--sbc-radius-pill,999px);background:var(--sbc-primary,#e50914);color:var(--sbc-on-primary,#fff);font-size:.66rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em}
.episode-summary{margin:0;font-size:.78rem;line-height:1.4;color:var(--sbc-text-secondary,#cbd2dc);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.episode-progress{height:3px;width:100%;border-radius:var(--sbc-radius-pill,999px);background:var(--sbc-track-bg,rgba(255,255,255,.16));overflow:hidden;margin-top:.2rem}
.episode-progress-fill{height:100%;background:var(--sbc-primary,#e50914)}
.state-card{padding:1.1rem;border-radius:var(--sbc-radius-md,10px);border:1px solid var(--sbc-border,rgba(255,255,255,.1));background:var(--sbc-tint-subtle,rgba(255,255,255,.04));color:var(--sbc-text-secondary,#cbd2dc);font-size:.86rem;line-height:1.5}
.error-card{border-color:var(--sbc-danger,#e50914);background:rgba(229,9,20,.1);color:var(--sbc-text,#f5f7fa)}
.error-card strong{display:block;margin-bottom:.25rem;color:var(--sbc-accent-soft,#fda4af)}
@media (max-width:640px){.drawer-backdrop{align-items:flex-end}.drawer-panel{width:100vw;height:min(85vh,100%);border-left:0;border-top:1px solid var(--sbc-border-strong,rgba(255,255,255,.16));border-radius:var(--sbc-radius-lg,14px) var(--sbc-radius-lg,14px) 0 0}}
@media (prefers-reduced-motion:reduce){.drawer-panel{animation:none!important;transition:none!important}}
`;
