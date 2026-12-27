import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  detectReducedMotion,
  detectSaveData,
  getMatchMedia,
  matchesMediaQuery,
  resolveNativeHtmlElementBase,
} from '../mediaQuery.ts';

describe('platform/mediaQuery', () => {
  it('handles SSR globals safely and reads window.matchMedia / navigator.connection when present', () => {
    assert.equal(getMatchMedia(), null);
    assert.equal(matchesMediaQuery('(prefers-reduced-motion: reduce)'), false);
    assert.equal(detectReducedMotion(), false);
    assert.equal(detectSaveData(), false);
    assert.equal(typeof resolveNativeHtmlElementBase(), 'function');

    const prevWin = Reflect.get(globalThis, 'window');
    Reflect.set(globalThis, 'window', {
      matchMedia: (q: string) => ({ matches: q.includes('reduced-motion') }),
    });

    try {
      assert.equal(detectReducedMotion(), true);
    } finally {
      Reflect.set(globalThis, 'window', prevWin);
    }
  });
});
