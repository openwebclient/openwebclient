import { SBC_BREAKPOINTS } from '@openwebclient/ui-tokens/constants';
import { SBC_UI_CONSTANTS } from '@openwebclient/ui-kit/styles';
import { PLAYER_ICON_MASKS } from './playerIcons.ts';

/** Cinema-grade integrated overlay player stylesheet with fullscreen, auto-hide HUD, and LRUD focus styling. */
export const PLAYER_STYLES = `${SBC_UI_CONSTANTS.KEYFRAME_LIVE_PULSE}
@keyframes toastPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.92)}100%{opacity:1;transform(-50%,-50%) scale(1)}}
@keyframes playerSpin{to{transform:rotate(360deg)}}
:host{display:block;width:100%}
.stage{position:relative;width:100%;background:#040508;border:1px solid var(--sbc-hud-border, rgba(255,255,255,.08));border-radius:var(--sbc-radius-lg,14px);overflow:hidden;color:var(--sbc-text,#f5f7fa);font-family:var(--sbc-font-sans,system-ui,sans-serif);box-shadow:0 28px 64px rgba(0,0,0,.78);user-select:none;outline:none}
.stage:fullscreen,.stage:-webkit-full-screen,.stage[data-fullscreen="true"]{width:100vw;height:100vh;max-height:none;border:0;border-radius:0;display:flex;flex-direction:column}
.viewport{position:relative;width:100%;aspect-ratio:16/9;min-height:280px;max-height:min(78vh,740px);background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden}
.stage:fullscreen .viewport,.stage:-webkit-full-screen .viewport,.stage[data-fullscreen="true"] .viewport{flex:1;height:100%;max-height:none;aspect-ratio:auto}
video{width:100%;height:100%;object-fit:contain;display:block;background:#000;cursor:pointer}
video::cue{opacity:0}
video::-webkit-media-text-track-display{display:none!important}
.loading-overlay{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:.65rem;background:radial-gradient(circle at center,rgba(4,5,8,.46),rgba(4,5,8,.16) 62%,transparent 100%);pointer-events:none;z-index:4}
.loading-spinner{width:42px;height:42px;border-radius:50%;border:3px solid var(--sbc-tint-hover, rgba(255,255,255,.22));border-top-color:var(--sbc-primary,#e50914);box-shadow:0 8px 24px rgba(0,0,0,.55);animation:playerSpin .8s linear infinite}
.loading-label{padding:.26rem .7rem;border-radius:999px;background:rgba(8,9,13,.8);backdrop-filter:blur(10px);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.16));color:var(--sbc-text,#f5f7fa);font:700 .78rem/1.3 var(--sbc-font-sans,system-ui,sans-serif);letter-spacing:.02em;text-shadow:0 1px 6px rgba(0,0,0,.7)}
@media (prefers-reduced-motion:reduce){.loading-spinner{animation:none}}
.pause-overlay{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:.65rem;background:radial-gradient(circle at center,rgba(4,5,8,.56),rgba(4,5,8,.22) 64%,transparent 100%);border:0;border-radius:0;height:auto;z-index:5;cursor:pointer}
.pause-overlay[hidden]{display:none!important}
.pause-play-circle{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:rgba(229,9,20,.92);border:2px solid var(--sbc-hud-border-strong,rgba(255,255,255,.32));box-shadow:0 14px 34px rgba(0,0,0,.72)}
.pause-play-circle::before{content:'';width:28px;height:28px;background:var(--sbc-on-primary,#fff);-webkit-mask-image:${PLAYER_ICON_MASKS.play};mask-image:${PLAYER_ICON_MASKS.play};-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;-webkit-mask-size:contain;mask-size:contain}
.pause-label{padding:.26rem .78rem;border-radius:999px;background:rgba(8,9,13,.84);backdrop-filter:blur(10px);border:1px solid var(--sbc-hud-border,rgba(255,255,255,.18));color:var(--sbc-text,#f5f7fa);font:700 .78rem/1.3 var(--sbc-font-sans,system-ui,sans-serif);letter-spacing:.02em}
.error-overlay{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:20px;background:radial-gradient(circle at center,rgba(18,8,12,.88),rgba(4,5,8,.76));backdrop-filter:blur(8px);z-index:7}
.error-overlay[hidden]{display:none!important}
.error-card{display:grid;gap:10px;justify-items:center;text-align:center;max-width:min(380px,100%);padding:18px 22px;border-radius:14px;background:rgba(16,18,26,.94);border:1px solid var(--sbc-danger,#e50914);box-shadow:0 20px 48px rgba(0,0,0,.78)}
.error-title{font:800 1rem/1.25 var(--sbc-font-sans,system-ui,sans-serif);color:var(--sbc-on-primary,#fff)}
.error-detail{margin:0;font:500 .82rem/1.4 var(--sbc-font-sans,system-ui,sans-serif);color:var(--sbc-danger-text,#ffe4e6)}
.error-retry-btn{height:36px;padding:0 18px;background:var(--sbc-primary,#e50914);border-color:transparent;color:var(--sbc-on-primary,#fff)}
.error-retry-btn:hover{background:var(--sbc-primary-hover,#ff2330)}
.stage[data-hud-hidden="true"] video{cursor:none}
.hud-top{position:absolute;inset-block-start:0;inset-inline:0;padding:16px 20px 44px;background:linear-gradient(180deg,rgba(4,5,8,.88) 0%,rgba(4,5,8,.42) 55%,transparent 100%);display:flex;justify-content:space-between;align-items:flex-start;gap:12px;z-index:6;transition:opacity 220ms ease}
.hud-title-group{display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap}
#title{font-size:1.05rem;font-weight:700;letter-spacing:-.01em;text-shadow:0 2px 10px rgba(0,0,0,.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:56vw}
.hud-top-actions{display:flex;align-items:center;gap:8px}
.pill{font-size:.7rem;font-weight:800;letter-spacing:.07em;text-transform:uppercase;padding:.24rem .62rem;border-radius:999px;background:rgba(16,18,24,.78);backdrop-filter:blur(10px);color:var(--sbc-text,#f5f7fa);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.14))}
.pill.live{display:inline-flex;align-items:center;gap:.35rem;background:var(--sbc-danger,#e50914);color:var(--sbc-on-primary,#fff);border-color:transparent}
.pill.live::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--sbc-on-primary,#fff);animation:livePulse 1.5s ease-in-out infinite}
.url-bar{position:absolute;inset-block-start:58px;inset-inline:20px;display:none;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(10,12,18,.92);backdrop-filter:blur(18px);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.16));box-shadow:0 16px 40px rgba(0,0,0,.72);z-index:9}
.stage[data-url-open="true"] .url-bar{display:flex}
.url-bar input{flex:1;min-width:0;padding:.46rem .75rem;border-radius:7px;border:1px solid var(--sbc-hud-border, rgba(255,255,255,.16));background:rgba(4,5,8,.85);color:var(--sbc-on-primary,#fff);font-size:.84rem}
.url-bar input:focus{outline:2px solid var(--sbc-primary,#e50914);border-color:transparent}
.hud-bottom{position:absolute;inset-block-end:0;inset-inline:0;padding:48px 18px 14px;background:linear-gradient(0deg,rgba(4,5,8,.94) 0%,rgba(4,5,8,.62) 60%,transparent 100%);display:flex;flex-direction:column;gap:8px;z-index:6;transition:opacity 220ms ease,transform 220ms ease}
.stage[data-hud-hidden="true"] .hud-top,.stage[data-hud-hidden="true"] .hud-bottom{opacity:0;pointer-events:none}
.stage[data-hud-hidden="true"] .hud-bottom{transform:translateY(8px)}
.scrubber-row{display:flex;align-items:center;gap:10px;width:100%}
#scrubber{flex:1;-webkit-appearance:none;appearance:none;height:4px;touch-action:pan-y;border-radius:999px;background:linear-gradient(90deg,var(--sbc-primary,#e50914) var(--progress-pct,0%),var(--sbc-hud-track, rgba(255,255,255,.26)) var(--progress-pct,0%));cursor:pointer;transition:height 140ms ease}
#scrubber:hover,#scrubber:focus-visible{height:7px}
#scrubber::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:var(--sbc-on-primary,#fff);box-shadow:0 0 0 2px var(--sbc-primary,#e50914);cursor:pointer}
.controls{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:nowrap;min-width:0}
.controls-left,.controls-right{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;min-width:0}
.time-readout{display:inline-flex;align-items:center;gap:4px;padding:0 6px;font:600 .78rem var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;color:rgba(245,247,250,.88);white-space:nowrap}
.time-sep{opacity:.45}
button,select{height:34px;border-radius:8px;border:1px solid var(--sbc-hud-border, rgba(255,255,255,.12));background:rgba(20,23,32,.72);backdrop-filter:blur(10px);color:var(--sbc-text,#f5f7fa);cursor:pointer;font-weight:600;font-size:.78rem;transition:background 140ms ease,border-color 140ms ease,transform 120ms ease}
button:hover,select:hover{background:var(--sbc-hud-hover, rgba(255,255,255,.16));border-color:var(--sbc-hud-border-strong, rgba(255,255,255,.32))}
button:focus-visible,select:focus-visible,#scrubber:focus-visible,#vol-slider:focus-visible{outline:none;box-shadow:0 0 0 2.5px var(--sbc-on-primary,#fff),0 0 0 5px var(--sbc-primary,#e50914)}
button.icon-btn{width:36px;height:36px;padding:0;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:0;line-height:0;color:transparent;position:relative;flex-shrink:0}
button.icon-btn::before{content:'';width:18px;height:18px;background:var(--sbc-on-primary,#fff);-webkit-mask-position:center;mask-position:center;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:contain;mask-size:contain}
button.icon-btn.primary{width:40px;height:40px;background:var(--sbc-primary,#e50914);border-color:transparent;box-shadow:0 6px 18px rgba(229,9,20,.45)}
button.icon-btn.primary:hover{background:var(--sbc-primary-hover,#ff2330);transform:scale(1.06)}
#btn-play::before{-webkit-mask-image:${PLAYER_ICON_MASKS.play};mask-image:${PLAYER_ICON_MASKS.play}}
#btn-play[data-playing="true"]::before{-webkit-mask-image:${PLAYER_ICON_MASKS.pause};mask-image:${PLAYER_ICON_MASKS.pause}}
button[data-cmd="seek-back"]::before{-webkit-mask-image:${PLAYER_ICON_MASKS.back10};mask-image:${PLAYER_ICON_MASKS.back10}}
button[data-cmd="seek-forward"]::before{-webkit-mask-image:${PLAYER_ICON_MASKS.fwd10};mask-image:${PLAYER_ICON_MASKS.fwd10}}
#btn-mute::before{-webkit-mask-image:${PLAYER_ICON_MASKS.volOn};mask-image:${PLAYER_ICON_MASKS.volOn}}
#btn-mute[data-muted="true"]::before{-webkit-mask-image:${PLAYER_ICON_MASKS.volMute};mask-image:${PLAYER_ICON_MASKS.volMute}}
#btn-pip::before{-webkit-mask-image:${PLAYER_ICON_MASKS.pip};mask-image:${PLAYER_ICON_MASKS.pip}}
#btn-fs::before{-webkit-mask-image:${PLAYER_ICON_MASKS.fsEnter};mask-image:${PLAYER_ICON_MASKS.fsEnter}}
#btn-fs[data-fullscreen="true"]::before{-webkit-mask-image:${PLAYER_ICON_MASKS.fsExit};mask-image:${PLAYER_ICON_MASKS.fsExit}}
#btn-toggle-url::before{-webkit-mask-image:${PLAYER_ICON_MASKS.link};mask-image:${PLAYER_ICON_MASKS.link}}
#btn-toggle-qos::before{-webkit-mask-image:${PLAYER_ICON_MASKS.stats};mask-image:${PLAYER_ICON_MASKS.stats}}
button[data-cmd="download"]::before{-webkit-mask-image:${PLAYER_ICON_MASKS.download};mask-image:${PLAYER_ICON_MASKS.download}}
button.text-pill{padding:0 12px;border-radius:999px;font-size:.76rem;font-weight:700}
button.frame-pill{padding:0 9px;font-family:var(--sbc-font-mono,monospace);font-size:.72rem}
#btn-autoplay[aria-pressed="true"],#btn-skip-mode[aria-pressed="true"]{border-color:var(--sbc-primary,#e50914);background:rgba(229,9,20,.26);color:var(--sbc-on-primary,#fff)}
button:disabled,button[aria-disabled="true"],select:disabled,#scrubber:disabled{opacity:.42;cursor:not-allowed}
#btn-jump-live{background:var(--sbc-danger,#e50914);border-color:transparent;color:var(--sbc-on-primary,#fff)}
.skip-actions{position:absolute;inset-block-end:112px;inset-inline-end:20px;z-index:8;display:flex;gap:8px}
#btn-skip,#btn-undo-skip{height:38px;background:rgba(15,17,24,.9);border-color:var(--sbc-hud-border-strong, rgba(255,255,255,.45));color:var(--sbc-on-primary,#fff)}
#btn-skip{padding:0 16px}
.skip-status{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
select{padding:0 10px;max-width:132px;text-overflow:ellipsis}
#sel-sub[data-cc-active="true"]{border-color:var(--sbc-primary,#e50914);background:rgba(229,9,20,.22)}
.vol-wrap{display:inline-flex;align-items:center;gap:6px}
#vol-slider{width:68px;height:4px;accent-color:var(--sbc-on-primary,#fff);cursor:pointer}
.caption-overlay{position:absolute;bottom:108px;left:50%;transform:translateX(-50%);max-width:86%;padding:.32rem .78rem;border-radius:6px;text-align:center;pointer-events:none;white-space:pre-line;display:none;z-index:5;transition:bottom 220ms ease}
.stage[data-hud-hidden="true"] .caption-overlay{bottom:28px}
.subtitle-status{position:absolute;inset-block-start:58px;left:50%;transform:translateX(-50%);max-width:86%;padding:.34rem .82rem;border-radius:999px;background:rgba(18,20,28,.9);backdrop-filter:blur(12px);border:1px solid rgba(251,191,36,.45);color:var(--sbc-warn-text,#fde68a);font:600 .76rem/1.3 var(--sbc-font-sans,system-ui,sans-serif);pointer-events:none;display:none;z-index:7;text-align:center;box-shadow:0 10px 28px rgba(0,0,0,.6)}
.subtitle-status[data-severity="error"]{border-color:rgba(248,113,113,.65);color:var(--sbc-danger-text,#fecaca);background:rgba(69,10,15,.92)}
.subtitle-status[data-severity="ok"]{border-color:rgba(74,222,128,.45);color:var(--sbc-success-text,#bbf7d0)}
.action-toast{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);padding:.55rem 1.15rem;border-radius:999px;background:rgba(8,9,13,.84);backdrop-filter:blur(14px);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.18));color:var(--sbc-on-primary,#fff);font:700 .92rem var(--sbc-font-sans,system-ui,sans-serif);letter-spacing:.02em;pointer-events:none;display:none;z-index:8;animation:toastPop 140ms ease}
.rating-bug{position:absolute;top:60px;inset-inline-start:20px;background:rgba(8,9,13,.84);backdrop-filter:blur(10px);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.12));border-inline-start:3px solid var(--sbc-primary,#e50914);color:var(--sbc-text,#f5f7fa);padding:.35rem .68rem;border-radius:6px;font:800 .8rem/1.3 var(--sbc-font-sans,system-ui,sans-serif);display:none;pointer-events:none;z-index:5}
.scrub-preview{position:absolute;bottom:106px;inset-inline-end:20px;max-width:calc(100% - 40px);background:rgba(10,12,18,.94);backdrop-filter:blur(14px);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.2));color:var(--sbc-text,#f5f7fa);padding:.38rem;border-radius:8px;font:600 .74rem var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;box-shadow:0 14px 32px rgba(0,0,0,.72);display:none;text-align:center;z-index:8}
.scrub-preview img{display:none;width:160px;height:90px;object-fit:cover;border-radius:4px;margin-bottom:.25rem}
.banner{position:absolute;inset-block-end:112px;inset-inline-start:20px;max-width:min(440px,calc(100% - 40px));padding:.55rem .85rem;border-radius:10px;background:rgba(14,16,24,.92);backdrop-filter:blur(14px);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.22));color:var(--sbc-text,#f5f7fa);font-size:.82rem;display:none;justify-content:space-between;align-items:center;gap:10px;z-index:8}
.banner.error{background:rgba(127,16,24,.92);border-color:var(--sbc-danger,#e50914);color:var(--sbc-danger-text,#ffe4e6)}
.unmute-pill{position:absolute;inset-block-start:58px;left:50%;transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:.48rem 1rem;border-radius:999px;background:rgba(10,12,18,.92);backdrop-filter:blur(14px);border:1px solid var(--sbc-primary,#e50914);color:var(--sbc-on-primary,#fff);font:700 .8rem/1 var(--sbc-font-sans,system-ui,sans-serif);cursor:pointer;z-index:9;box-shadow:0 12px 28px rgba(0,0,0,.65)}
.unmute-pill:hover,.unmute-pill:focus-visible{background:var(--sbc-primary,#e50914);outline:2px solid var(--sbc-border-accent,#fff);outline-offset:2px}
.unmute-pill[hidden]{display:none!important}
.qos{position:absolute;inset-block-start:58px;inset-inline-end:20px;max-width:min(420px,calc(100% - 40px));padding:.48rem .75rem;border-radius:8px;background:rgba(8,9,13,.88);backdrop-filter:blur(12px);border:1px solid var(--sbc-hud-border, rgba(255,255,255,.14));font:500 .72rem/1.45 var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;color:var(--sbc-text-secondary,#cbd5e1);display:none;z-index:7}
.stage[data-qos-open="true"] .qos:not(:empty){display:block}
.stage[data-theater="true"]{width:100vw;max-width:100%;border-radius:0}
.stage[data-theater="true"] .viewport{max-height:min(88vh,860px)}
#btn-theater[aria-pressed="true"]{border-color:var(--sbc-primary,#e50914);background:rgba(229,9,20,.26);color:var(--sbc-on-primary,#fff)}
.next-episode-slot{position:absolute;inset-block-end:112px;inset-inline-start:20px;z-index:9;max-width:min(420px,calc(100% - 40px))}
.sbc-next-episode-card{display:grid;gap:8px;padding:12px 14px;border-radius:12px;background:rgba(12,14,20,.94);backdrop-filter:blur(14px);border:1px solid var(--sbc-hud-border-strong,rgba(255,255,255,.22));box-shadow:0 18px 40px rgba(0,0,0,.78)}
.sbc-next-episode-thumb{height:76px;border-radius:8px;background-size:cover;background-position:center}
.sbc-next-episode-countdown{margin:0;font:700 .74rem var(--sbc-font-sans,system-ui,sans-serif);color:var(--sbc-primary,#e50914);text-transform:uppercase;letter-spacing:.04em}
.sbc-next-episode-series,.sbc-next-episode-badge{font-size:.72rem;color:var(--sbc-text-muted,#94a3b8);margin-inline-end:6px}
.sbc-next-episode-actions{display:flex;gap:8px;flex-wrap:wrap}
.shortcut-overlay{position:absolute;inset:0;z-index:12;display:grid;place-items:center;padding:16px;background:rgba(4,5,8,.82);backdrop-filter:blur(10px)}
.shortcut-overlay[hidden]{display:none}
.settings-menu{position:absolute;inset-block-end:88px;inset-inline-end:16px;width:min(320px,calc(100% - 32px));max-height:calc(100% - 120px);overflow:auto;padding:12px;border-radius:12px;background:rgba(12,14,20,.95);backdrop-filter:blur(16px);border:1px solid var(--sbc-hud-border-strong,rgba(255,255,255,.2));box-shadow:0 18px 40px rgba(0,0,0,.78);display:grid;gap:8px;z-index:10}
.settings-menu[hidden]{display:none!important}
.settings-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:.78rem;color:var(--sbc-text-secondary,#cbd5e1)}
.settings-row select{max-width:168px;flex:0 1 auto}
.settings-actions{display:flex;flex-wrap:wrap;gap:6px;padding-top:4px;border-top:1px solid var(--sbc-hud-border,rgba(255,255,255,.1))}
.sbc-shortcut-dialog{width:min(620px,100%);max-height:85%;overflow:auto;padding:16px 18px;border-radius:12px;background:rgba(14,16,24,.96);border:1px solid var(--sbc-hud-border-strong,rgba(255,255,255,.2));color:var(--sbc-text,#f5f7fa)}
.sbc-shortcut-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.sbc-shortcut-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.sbc-shortcut-row{display:flex;justify-content:space-between;gap:8px;font-size:.78rem;padding:3px 0}
.sbc-shortcut-key{padding:2px 6px;border-radius:5px;border:1px solid var(--sbc-border-strong,rgba(255,255,255,.22));background:var(--sbc-tint-subtle,rgba(255,255,255,.08));font-family:var(--sbc-font-mono,monospace);font-size:.72rem}
@media (max-width:${SBC_BREAKPOINTS.COMPACT}px){.hud-top{padding:10px 12px 24px}.hud-bottom{padding:24px 10px 8px;gap:6px}.vol-wrap #vol-slider,#btn-pip,#btn-theater,button[data-cmd="download"],#sel-rate{display:none}select{max-width:86px;font-size:.72rem;padding:0 6px;height:32px}button.icon-btn{width:34px;height:34px}.caption-overlay{bottom:82px}.stage[data-hud-hidden="false"] .rating-bug{display:none!important}}
`;
