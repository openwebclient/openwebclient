import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { SbcRecyclerRail, type RecyclerRailItem } from '@openwebclient/ui-recycler';
import { mountComponent, MockElement, type MockShadowRoot } from '#test-harness';

const TITLE = 'All Open-Source Titles';

interface WheelOptions {
  deltaX?: number;
  deltaY?: number;
  deltaMode?: number;
  shiftKey?: boolean;
  preventDefault?: () => void;
}

interface KeyOptions {
  preventDefault?: () => void;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

let focusedNode: MockElement | null = null;
Object.assign(MockElement.prototype, {
  focus(this: MockElement): void {
    focusedNode = this;
  },
});

after(() => {
  focusedNode = null;
  Reflect.deleteProperty(MockElement.prototype, 'focus');
});

function focusedAttribute(name: string): string | null {
  return focusedNode?.getAttribute(name) ?? null;
}

function focusedTarget(): MockElement {
  assert.ok(focusedNode, 'expected a rail node to receive focus');
  return focusedNode;
}

function buildItems(count = 29): RecyclerRailItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `anime-${String(index).padStart(3, '0')}`,
    title: `Title ${index}`,
    kind: 'MOVIE',
    rating: 'PG',
    year: 2026,
    durationLabel: `${20 + index}m`,
    posterUrl: `https://cdn.example/poster-${index}.jpg`,
  }));
}

function mountRail(items: RecyclerRailItem[], clientWidth = 1208) {
  const props: Record<string, unknown> = { clientWidth, titleText: TITLE, items };
  return mountComponent(SbcRecyclerRail, { props });
}

function queryViewport(root: MockShadowRoot): MockElement {
  const viewport = root.querySelector('.viewport');
  assert.ok(viewport, 'expected .viewport to be rendered');
  return viewport;
}

function viewportScrollLeft(root: MockShadowRoot): number {
  const value: unknown = Reflect.get(queryViewport(root), 'scrollLeft');
  return typeof value === 'number' ? value : 0;
}

function queryNav(root: MockShadowRoot, dir: -1 | 1): MockElement {
  const match = root.querySelectorAll('.rail-nav').find((btn) => btn.getAttribute('data-scroll') === String(dir));
  assert.ok(match, `expected rail nav button ${dir}`);
  return match;
}

function cardIds(root: MockShadowRoot): string[] {
  return root.querySelectorAll('.card').map((card) => card.getAttribute('data-id') ?? '');
}

function assertVirtualSnapshot(root: MockShadowRoot, total: number): string[] {
  const cards = root.querySelectorAll('.card');
  const ids = cards.map((card) => card.getAttribute('data-id') ?? '');
  const indexes = cards.map((card) => Number(card.getAttribute('data-index')));
  assert.equal(new Set(ids).size, ids.length, 'mounted window must not contain duplicate cards');
  assert.ok(ids.every((id) => id.length > 0), 'mounted window must not contain blank cards');
  indexes.forEach((index, position) => {
    if (position === 0) return;
    assert.equal(index, (indexes[position - 1] ?? -99) + 1, 'mounted card indexes must be contiguous');
  });
  assert.ok(root.innerHTML.includes(`Mounted ${ids.length} / ${total} nodes`));
  return ids;
}

function scrollViewportTo(root: MockShadowRoot, position: number): MockElement {
  const viewport = queryViewport(root);
  Reflect.set(viewport, 'scrollLeft', position);
  viewport.dispatchEvent({ type: 'scroll' });
  return queryViewport(root);
}

function dispatchWheel(target: MockElement, options: WheelOptions): void {
  target.dispatchEvent({ type: 'wheel', ...options });
}

function dispatchKey(target: MockElement, key: string, options: KeyOptions = {}): void {
  target.dispatchEvent({ type: 'keydown', key, ...options });
}

describe('SbcRecyclerRail', () => {
  it('renders 16:9 artwork thumbnails and emits sbc-select-item on click', () => {
    const mounted = mountComponent(SbcRecyclerRail, {
      props: {
        titleText: 'Browse',
        items: [
          {
            id: 'm1',
            title: 'Sintel',
            kind: 'MOVIE',
            rating: 'PG',
            year: 2010,
            durationLabel: '15m',
            posterUrl: 'https://cdn.example/sintel.jpg',
          },
        ],
      },
    });

    try {
      const html = mounted.root.innerHTML;
      assert.ok(html.includes("background-image:url('https://cdn.example/sintel.jpg')"));
      assert.ok(html.includes('<img class="thumb-img" src="https://cdn.example/sintel.jpg"'));
      assert.ok(html.includes('.thumb{position:relative;width:100%;height:124px;'));
      assert.ok(html.includes('Mounted 1 / 1 nodes'));

      const btn = mounted.root.querySelector('button[data-id="m1"]');
      assert.ok(btn);
      btn.click();
      assert.equal(mounted.dispatched[0]?.type, 'sbc-select-item');
      assert.equal(mounted.dispatched[0]?.detail['id'], 'm1');
      assert.equal(focusedNode, null);
    } finally {
      mounted.el.disconnectedCallback();
    }
  });

  it('renders accessible scroll controls with disabled states at bounds', () => {
    const mounted = mountRail(buildItems());
    try {
      const root = mounted.root;
      assert.ok(root.innerHTML.includes('overflow-x:auto'));
      assert.ok(root.innerHTML.includes('Mounted 9 / 29 nodes'));
      const left = queryNav(root, -1);
      const right = queryNav(root, 1);
      assert.equal(left.disabled, true);
      assert.equal(left.hasAttribute('disabled'), true);
      assert.equal(left.getAttribute('aria-disabled'), 'true');
      assert.equal(right.disabled, false);
      assert.equal(right.hasAttribute('disabled'), false);
      assert.equal(left.getAttribute('aria-label'), `Scroll ${TITLE} left`);
      assert.equal(right.getAttribute('aria-label'), `Scroll ${TITLE} right`);
      assert.equal(left.getAttribute('aria-controls'), 'recycler-rail-viewport');
      const viewport = queryViewport(root);
      assert.equal(viewport.getAttribute('tabindex'), '0');
      assert.equal(viewport.getAttribute('role'), 'region');
    } finally {
      mounted.el.disconnectedCallback();
    }
  });

  it('disables both controls when items do not overflow and handles empty rails', () => {
    const single = mountRail(buildItems(1));
    const empty = mountRail([]);
    try {
      assert.equal(queryNav(single.root, -1).disabled, true);
      assert.equal(queryNav(single.root, 1).disabled, true);
      assert.ok(single.root.innerHTML.includes('Mounted 1 / 1 nodes'));
      assert.equal(queryNav(empty.root, -1).disabled, true);
      assert.equal(queryNav(empty.root, 1).disabled, true);
      assert.ok(empty.root.innerHTML.includes('Mounted 0 / 0 nodes'));
      assert.equal(cardIds(empty.root).length, 0);
    } finally {
      single.el.disconnectedCallback();
      empty.el.disconnectedCallback();
    }
  });

  it('moves through every virtual window with controls and exposes bounds state', () => {
    const mounted = mountRail(buildItems());
    try {
      const root = mounted.root;
      const seen = new Set(assertVirtualSnapshot(root, 29));
      let rightClicks = 0;
      for (let step = 0; step < 15; step += 1) {
        const right = queryNav(root, 1);
        if (right.disabled) break;
        right.click();
        rightClicks += 1;
        for (const id of assertVirtualSnapshot(root, 29)) seen.add(id);
      }

      assert.ok(rightClicks > 0);
      const rightAtEnd = queryNav(root, 1);
      assert.equal(rightAtEnd.disabled, true);
      assert.equal(rightAtEnd.hasAttribute('disabled'), true);
      assert.equal(rightAtEnd.getAttribute('aria-disabled'), 'true');
      assert.equal(queryNav(root, -1).disabled, false);
      assert.equal(viewportScrollLeft(root), 5520);
      assert.ok(cardIds(root).includes('anime-028'));
      assert.equal(seen.size, 29);
      assert.equal(focusedAttribute('data-scroll'), '-1');

      let leftClicks = 0;
      for (let step = 0; step < 15; step += 1) {
        const left = queryNav(root, -1);
        if (left.disabled) break;
        left.click();
        leftClicks += 1;
        assertVirtualSnapshot(root, 29);
      }
      assert.ok(leftClicks > 0);
      assert.equal(queryNav(root, -1).disabled, true);
      assert.equal(queryNav(root, 1).disabled, false);
      assert.equal(viewportScrollLeft(root), 0);
      assert.ok(cardIds(root).includes('anime-000'));
      assert.equal(focusedAttribute('data-scroll'), '1');
    } finally {
      mounted.el.disconnectedCallback();
    }
  });

  it('updates the virtual window across all items on native horizontal scroll', () => {
    const mounted = mountRail(buildItems());
    try {
      const root = mounted.root;
      const seen = new Set(assertVirtualSnapshot(root, 29));

      scrollViewportTo(root, 500);
      assert.equal(viewportScrollLeft(root), 500);
      assert.ok(root.innerHTML.includes('Mounted 11 / 29 nodes'));
      const afterHalfPage = assertVirtualSnapshot(root, 29);
      assert.ok(afterHalfPage.includes('anime-010'));
      for (const id of afterHalfPage) seen.add(id);

      for (const position of [1000, 1600, 2400, 3200, 4000, 4800, 6200]) {
        scrollViewportTo(root, position);
        assert.equal(viewportScrollLeft(root), Math.min(position, 5520));
        for (const id of assertVirtualSnapshot(root, 29)) seen.add(id);
      }

      assert.equal(seen.size, 29);
      assert.ok(cardIds(root).includes('anime-028'));
      assert.equal(queryNav(root, 1).disabled, true);
      assert.equal(queryNav(root, -1).disabled, false);
    } finally {
      mounted.el.disconnectedCallback();
    }
  });

  it('clamps scroll state without blanks when the item list shrinks', () => {
    const mounted = mountRail(buildItems());
    try {
      const root = mounted.root;
      scrollViewportTo(root, 5520);
      assert.ok(cardIds(root).includes('anime-028'));

      mounted.el.items = buildItems().slice(0, 4);
      assert.equal(viewportScrollLeft(root), 0);
      assert.deepEqual(cardIds(root), ['anime-000', 'anime-001', 'anime-002', 'anime-003']);
      assert.ok(root.innerHTML.includes('Mounted 4 / 4 nodes'));
      assert.equal(queryNav(root, -1).disabled, true);
      assert.equal(queryNav(root, 1).disabled, true);
    } finally {
      mounted.el.disconnectedCallback();
    }
  });

  it('supports ArrowLeft/ArrowRight/Home/End keyboard navigation with virtualized focus', () => {
    const mounted = mountRail(buildItems());
    try {
      const root = mounted.root;
      focusedNode = null;
      const first = root.querySelector('button[data-id="anime-000"]');
      assert.ok(first);

      let prevented = false;
      dispatchKey(first, 'ArrowRight', { preventDefault: () => { prevented = true; } });
      assert.equal(prevented, true);
      assert.equal(focusedAttribute('data-id'), 'anime-001');
      assert.equal(viewportScrollLeft(root), 0);

      dispatchKey(focusedTarget(), 'ArrowLeft');
      assert.equal(focusedAttribute('data-id'), 'anime-000');

      const lastMounted = root.querySelector('button[data-id="anime-008"]');
      assert.ok(lastMounted);
      dispatchKey(lastMounted, 'ArrowRight');
      assert.equal(focusedAttribute('data-id'), 'anime-009');
      assert.ok(cardIds(root).includes('anime-009'));
      assert.ok(viewportScrollLeft(root) > 0);
      assertVirtualSnapshot(root, 29);

      dispatchKey(focusedTarget(), 'End');
      assert.equal(focusedAttribute('data-id'), 'anime-028');
      assert.equal(viewportScrollLeft(root), 5520);
      assert.equal(queryNav(root, 1).disabled, true);
      assert.ok(cardIds(root).includes('anime-028'));
      assertVirtualSnapshot(root, 29);

      dispatchKey(focusedTarget(), 'Home');
      assert.equal(focusedAttribute('data-id'), 'anime-000');
      assert.equal(viewportScrollLeft(root), 0);
      assert.equal(queryNav(root, -1).disabled, true);
      assertVirtualSnapshot(root, 29);

      const viewport = queryViewport(root);
      dispatchKey(viewport, 'ArrowRight');
      assert.equal(focusedAttribute('data-id'), 'anime-001');
      dispatchKey(queryViewport(root), 'End');
      assert.equal(focusedAttribute('data-id'), 'anime-028');
      dispatchKey(queryViewport(root), 'Home');
      assert.equal(focusedAttribute('data-id'), 'anime-000');
    } finally {
      mounted.el.disconnectedCallback();
    }
  });

  it('supports Shift+wheel and horizontal wheel, preserves vertical page scroll, and passes through at bounds', () => {
    const mounted = mountRail(buildItems());
    try {
      const root = mounted.root;
      let shiftPrevented = false;
      dispatchWheel(queryViewport(root), {
        deltaY: 500,
        shiftKey: true,
        preventDefault: () => { shiftPrevented = true; },
      });
      assert.equal(shiftPrevented, true);
      assert.equal(viewportScrollLeft(root), 500);
      assert.ok(root.innerHTML.includes('Mounted 11 / 29 nodes'));
      assert.ok(cardIds(root).includes('anime-010'));

      let horizontalPrevented = false;
      dispatchWheel(queryViewport(root), {
        deltaX: 500,
        deltaY: 20,
        preventDefault: () => { horizontalPrevented = true; },
      });
      assert.equal(horizontalPrevented, true);
      assert.equal(viewportScrollLeft(root), 1000);
      assertVirtualSnapshot(root, 29);

      let plainVerticalPrevented = false;
      dispatchWheel(queryViewport(root), {
        deltaY: 300,
        shiftKey: false,
        preventDefault: () => { plainVerticalPrevented = true; },
      });
      assert.equal(plainVerticalPrevented, false);
      assert.equal(viewportScrollLeft(root), 1000);
      assertVirtualSnapshot(root, 29);

      let jumpPrevented = false;
      dispatchWheel(queryViewport(root), {
        deltaX: 99999,
        preventDefault: () => { jumpPrevented = true; },
      });
      assert.equal(jumpPrevented, true);
      assert.equal(viewportScrollLeft(root), 5520);
      assert.equal(queryNav(root, 1).disabled, true);

      let endPrevented = false;
      dispatchWheel(queryViewport(root), {
        deltaX: 500,
        preventDefault: () => { endPrevented = true; },
      });
      assert.equal(endPrevented, false);
      assert.equal(viewportScrollLeft(root), 5520);

      scrollViewportTo(root, 0);
      let startPrevented = false;
      dispatchWheel(queryViewport(root), {
        deltaY: -500,
        shiftKey: true,
        preventDefault: () => { startPrevented = true; },
      });
      assert.equal(startPrevented, false);
      assert.equal(viewportScrollLeft(root), 0);
    } finally {
      mounted.el.disconnectedCallback();
    }
  });

  it('preserves native touch scrolling and card selection after virtualization', () => {
    const mounted = mountRail(buildItems());
    try {
      const root = mounted.root;
      const initialViewport = queryViewport(root);
      assert.equal(initialViewport.listeners.has('touchstart'), false);
      assert.equal(initialViewport.listeners.has('touchmove'), false);
      assert.equal(initialViewport.listeners.has('pointerdown'), false);
      assert.ok(root.innerHTML.includes('touch-action:pan-x pan-y'));

      let prevented = false;
      initialViewport.dispatchEvent({ type: 'touchstart', preventDefault: () => { prevented = true; } });
      initialViewport.dispatchEvent({ type: 'touchmove', preventDefault: () => { prevented = true; } });
      assert.equal(prevented, false);

      scrollViewportTo(root, 5520);
      const lastCard = root.querySelector('button[data-id="anime-028"]');
      assert.ok(lastCard);
      lastCard.click();
      assert.equal(mounted.dispatched.length, 1);
      assert.equal(mounted.dispatched[0]?.type, 'sbc-select-item');
      assert.equal(mounted.dispatched[0]?.detail['id'], 'anime-028');
      const selected = mounted.dispatched[0]?.detail['item'];
      assert.ok(typeof selected === 'object' && selected !== null && 'title' in selected);
      assert.equal(selected.title, 'Title 28');
    } finally {
      mounted.el.disconnectedCallback();
    }
  });
});
