import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ResolvedDisplayLayout, SbcSideNav } from '#src/index.js';
import { asDomDouble } from '#test-harness';
import {
  applyWorkbenchDisplayLayout,
  resolveSideNavBinding,
  WORKBENCH_LAYOUT_MODE_OPTIONS,
} from '../displayMatrixBridge.ts';

describe('workbench/displayMatrixBridge', () => {
  it('maps navChrome values to SbcSideNav layouts and applies dogfood preview sizing', () => {
    assert.ok(WORKBENCH_LAYOUT_MODE_OPTIONS.some((o) => o.id === 'tv-10ft'));
    assert.deepEqual(resolveSideNavBinding('collapsed-rail'), { layout: 'rail', collapsible: false });
    assert.deepEqual(resolveSideNavBinding('bottom-bar'), { layout: 'bottom-bar', collapsible: false });
    assert.deepEqual(resolveSideNavBinding('top-bar-drawer'), { layout: 'drawer', collapsible: true });
    assert.deepEqual(resolveSideNavBinding('top-bar'), { layout: 'top-bar', collapsible: false });

    const attrs = new Map<string, string>();
    const styles: Record<string, string> = {};
    const shellEl = asDomDouble<HTMLElement>({
      style: {
        set maxWidth(v: string) { styles['maxWidth'] = v; },
        set marginInline(v: string) { styles['marginInline'] = v; },
        removeProperty(prop: string) { delete styles[prop]; },
      },
      setAttribute(k: string, v: string) { attrs.set(k, v); },
      removeAttribute(k: string) { attrs.delete(k); },
    });
    const navEl = asDomDouble<SbcSideNav>({ layout: 'top-bar', collapsible: false });

    applyWorkbenchDisplayLayout(
      shellEl,
      navEl,
      asDomDouble<ResolvedDisplayLayout>({
        mode: 'mobile-compact',
        navChrome: 'bottom-bar',
        strictBinding: false,
        overrideSource: 'scale',
        containerWidth: 390,
        containerHeight: 844,
      }),
    );

    assert.equal(navEl.layout, 'bottom-bar');
    assert.equal(styles['maxWidth'], '390px');
    assert.equal(attrs.get('data-dogfood-preview'), 'true');
  });
});
