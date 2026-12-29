/** Minimal classList contract implemented by `MockElement`. */
export interface MockClassList {
  _set: Set<string>;
  add: (...cls: string[]) => void;
  remove: (...cls: string[]) => void;
  toggle: (c: string, force?: boolean) => void;
  contains: (c: string) => boolean;
}

/** Synthetic DOM event object dispatched on `MockElement` or mounted components. */
export interface MockEvent {
  type: string;
  target?: MockElement | undefined;
  detail?: unknown;
  preventDefault?: () => void;
  [key: string]: unknown;
}

/** Listener callback accepted by `MockElement.addEventListener`. */
export type MockEventListener = (event: MockEvent) => void;

/** Lightweight DOM element mock supporting attributes, classes, events, and media properties. */
export class MockElement {
  tagName: string;
  attrs: Map<string, string>;
  children: MockElement[];
  listeners: Map<string, MockEventListener[]>;
  textContent: string;
  value: string;
  checked: boolean;
  type: string;
  style: Record<string, string>;
  hidden: boolean;
  disabled: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  paused: boolean;
  classList: MockClassList;
  _shadowRoot?: { querySelectorAll(selector: string): MockElement[]; querySelector(selector: string): MockElement | null };

  constructor(tagName: string, attrs: Record<string, string> = {}) {
    this.tagName = String(tagName || 'div').toUpperCase();
    this.attrs = new Map(Object.entries(attrs));
    this.children = [];
    this.listeners = new Map();
    this.textContent = '';

    this.value = attrs['value'] ?? '';
    this.checked = 'checked' in attrs;
    this.type = attrs['type'] ?? '';
    this.style = {};
    this.hidden = false;
    this.disabled = 'disabled' in attrs;
    this.currentTime = 0;
    this.duration = 120;
    this.playbackRate = 1;
    this.paused = true;

    this.classList = {
      _set: new Set(String(attrs['class'] || '').split(/\s+/).filter(Boolean)),
      add: (...cls: string[]) => cls.forEach((c) => this.classList._set.add(c)),
      remove: (...cls: string[]) => cls.forEach((c) => this.classList._set.delete(c)),
      toggle: (c: string, force?: boolean) => {
        const next = force ?? !this.classList._set.has(c);
        if (next) this.classList._set.add(c);
        else this.classList._set.delete(c);
      },
      contains: (c: string) => this.classList._set.has(c),
    };
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.attrs.has(name);
  }

  setAttribute(name: string, value: unknown): void {
    this.attrs.set(name, String(value));
  }

  removeAttribute(name: string): void {
    this.attrs.delete(name);
  }

  addEventListener(type: string, fn: MockEventListener): void {
    const list = this.listeners.get(type) ?? [];
    list.push(fn);
    this.listeners.set(type, list);
  }

  removeEventListener(type: string, fn: MockEventListener): void {
    const arr = this.listeners.get(type);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx >= 0) arr.splice(idx, 1);
  }

  dispatchEvent(ev: MockEvent = { type: '' }): boolean {
    if (!ev.target) ev.target = this;
    if (!ev.preventDefault) ev.preventDefault = () => {};
    for (const fn of this.listeners.get(ev.type) ?? []) fn(ev);
    return true;
  }

  click(): void {
    this.dispatchEvent({ type: 'click' });
  }

  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
  }

  querySelectorAll(selector: string): MockElement[] {
    return this._shadowRoot ? this._shadowRoot.querySelectorAll(selector) : [];
  }

  querySelector(selector: string): MockElement | null {
    return this._shadowRoot ? this._shadowRoot.querySelector(selector) : null;
  }
}
