import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SBC_CINEMA_SHELL_CSS,
  SBC_DARK_VIEWPORT_ISOLATION_CSS,
  SBC_SHELL_TOKENS,
  buildCinemaShellStylesheet,
} from '../index.ts';

describe('@openwebclient/ui-tokens/shell', () => {
  it('exports unified dark/light cinema shell CSS with light-mode tokens and sr-only utility', () => {
    assert.match(SBC_CINEMA_SHELL_CSS, /:root\[data-theme="light"\]/);
    assert.match(SBC_CINEMA_SHELL_CSS, /--sbc-focus-glow/);
    assert.match(SBC_CINEMA_SHELL_CSS, /--sbc-specular-top/);
    assert.match(SBC_CINEMA_SHELL_CSS, /scrollbar-width:thin/);
    assert.match(SBC_CINEMA_SHELL_CSS, /\.sbc-sr-only/);
    assert.match(SBC_CINEMA_SHELL_CSS, /\.sbc-action-feedback:empty\{display:none\}/);
    assert.match(SBC_CINEMA_SHELL_CSS, /prefers-reduced-motion:reduce/);
  });

  it('isolates dark cinema viewports in light mode', () => {
    assert.match(SBC_DARK_VIEWPORT_ISOLATION_CSS, /sbc-video-player/);
    assert.match(SBC_DARK_VIEWPORT_ISOLATION_CSS, /sbc-hero/);
  });

  it('exposes shell token references including safe-area inset', () => {
    assert.equal(SBC_SHELL_TOKENS.safeAreaInset, 'var(--sbc-safe-area-inset, 0px)');
    assert.ok(SBC_SHELL_TOKENS.focusGlow.includes('--sbc-focus-glow'));
    assert.ok(SBC_SHELL_TOKENS.specularTop.includes('--sbc-specular-top'));
  });

  it('builds stylesheet with optional extra CSS', () => {
    assert.equal(buildCinemaShellStylesheet(), SBC_CINEMA_SHELL_CSS);
    const extended = buildCinemaShellStylesheet('.custom{color:red}');
    assert.ok(extended.startsWith(SBC_CINEMA_SHELL_CSS));
    assert.ok(extended.endsWith('.custom{color:red}'));
  });
});
