/** Locates a native action button inside an active component's open shadow root. */
export interface FeedbackButtonSpec {
  readonly tag: string;
  readonly selector: string;
  readonly matchAttr?: string;
  readonly matchValue?: string;
}

/** Pending DOM feedback handle for a component-shadow button action. */
export interface PendingFeedback {
  restore(): void;
  focus(): void;
}

/** Callback options to run an async action with pending/settled feedback. */
export interface FeedbackActionOptions {
  readonly pending: Set<string>;
  readonly key: string;
  readonly rootContainer: EventTarget;
  readonly target: FeedbackButtonSpec;
  readonly busyLabel: string;
  readonly action: () => Promise<void>;
  readonly onError: (message: string) => void;
  readonly renderView?: () => void;
  readonly focus?: 'control' | 'view' | 'none';
}

interface ControlRef {
  readonly host: Record<string, unknown>;
  readonly button: Record<string, unknown>;
}

const IDLE_LABEL_ATTR = 'data-sbc-idle-label';

const isRecordObj = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const callMethod = (target: Record<string, unknown>, name: string, ...args: unknown[]): unknown => {
  const fn = target[name];
  return typeof fn === 'function' ? Reflect.apply(fn, target, args) : null;
};

const getAttr = (el: Record<string, unknown>, name: string): string | null => {
  const value = typeof el['getAttribute'] === 'function' ? callMethod(el, 'getAttribute', name) : el[name];
  return typeof value === 'string' ? value : null;
};

const setAttr = (el: Record<string, unknown>, name: string, value: string): void => {
  if (typeof el['setAttribute'] === 'function') callMethod(el, 'setAttribute', name, value);
  else Reflect.set(el, name, value);
};

const removeAttr = (el: Record<string, unknown>, name: string): void => {
  if (typeof el['removeAttribute'] === 'function') callMethod(el, 'removeAttribute', name);
  else Reflect.deleteProperty(el, name);
};

const readLabel = (el: Record<string, unknown>): string => {
  const text = el['textContent'] ?? el['innerText'];
  return typeof text === 'string' ? text : '';
};

const queryControl = (rootContainer: EventTarget, spec: FeedbackButtonSpec): ControlRef | null => {
  if (!isRecordObj(rootContainer)) return null;
  const host = callMethod(rootContainer, 'querySelector', spec.tag);
  const shadow = isRecordObj(host) ? host['shadowRoot'] : null;
  if (!isRecordObj(host) || !isRecordObj(shadow)) return null;

  const { matchAttr, matchValue } = spec;
  if (matchAttr && matchValue !== undefined) {
    const list = callMethod(shadow, 'querySelectorAll', spec.selector);
    if (list && typeof list === 'object') {
      const length = Reflect.get(list, 'length');
      for (let i = 0; typeof length === 'number' && i < length; i += 1) {
        const candidate = Reflect.get(list, i);
        if (isRecordObj(candidate) && getAttr(candidate, matchAttr) === matchValue) return { host, button: candidate };
      }
    }
  }

  const button = callMethod(shadow, 'querySelector', spec.selector);
  return isRecordObj(button) ? { host, button } : null;
};

/** Marks a component shadow button busy until `restore()` is called. */
export const beginControlFeedback = (
  rootContainer: EventTarget,
  spec: FeedbackButtonSpec,
  busyLabel: string,
): PendingFeedback => {
  const ref = queryControl(rootContainer, spec);
  if (!ref) return { restore: () => undefined, focus: () => undefined };

  const { button } = ref;
  const idleLabel = getAttr(button, IDLE_LABEL_ATTR) ?? readLabel(button);
  setAttr(button, IDLE_LABEL_ATTR, idleLabel);
  Reflect.set(button, 'disabled', true);
  setAttr(button, 'aria-busy', 'true');
  Reflect.set(button, 'textContent', busyLabel);

  return {
    restore: () => {
      const latest = queryControl(rootContainer, spec)?.button ?? button;
      Reflect.set(latest, 'disabled', false);
      removeAttr(latest, 'aria-busy');
      Reflect.set(latest, 'textContent', getAttr(latest, IDLE_LABEL_ATTR) ?? idleLabel);
    },
    focus: () => {
      const latest = queryControl(rootContainer, spec)?.button ?? button;
      callMethod(latest, 'focus');
    },
  };
};

/** Runs an async UI action with duplicate-click suppression and shadow-button busy feedback. */
export const runActionFeedback = async (options: FeedbackActionOptions): Promise<void> => {
  if (options.pending.has(options.key)) return;

  options.pending.add(options.key);
  const handle = beginControlFeedback(options.rootContainer, options.target, options.busyLabel);

  try {
    await options.action();
    options.renderView?.();
  } catch (err: unknown) {
    options.onError(err instanceof Error ? err.message : String(err));
  } finally {
    options.pending.delete(options.key);
    handle.restore();
    if (options.focus === 'control') handle.focus();
  }
};
