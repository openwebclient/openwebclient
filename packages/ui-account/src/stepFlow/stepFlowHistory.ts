/** Injectable history seam for `<sbc-step-flow-modal>` Back (`←`) and `popstate` integration. */
export interface StepFlowHistoryPort {
  pushState(data: unknown, unused: string, url?: string | null): void;
  back(): void;
  go?(delta: number): void;
  getState?(): unknown;
  addPopStateListener(listener: (ev: Event) => void): void;
  removePopStateListener(listener: (ev: Event) => void): void;
}

const isStepFlowHistoryState = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && Reflect.get(state, '__sbcStepFlow') === true;

/** Creates a browser `window.history` adapter when running in a DOM environment. */
export const createBrowserHistoryPort = (): StepFlowHistoryPort | null => {
  if (typeof window === 'undefined' || !window.history || typeof window.addEventListener !== 'function') {
    return null;
  }
  return {
    pushState: (data, unused, url) => window.history.pushState(data, unused, url ?? null),
    back: () => window.history.back(),
    go: (delta) => window.history.go(delta),
    getState: () => window.history.state,
    addPopStateListener: (listener) => window.addEventListener('popstate', listener),
    removePopStateListener: (listener) => window.removeEventListener('popstate', listener),
  };
};

/** Coordinates browser history entries with `<sbc-step-flow-modal>` step navigation. */
export class StepFlowHistoryController {
  private readonly port: StepFlowHistoryPort | null;
  private depth = 0;
  private listener: ((ev: Event) => void) | null = null;

  constructor(port: StepFlowHistoryPort | null) {
    this.port = port;
  }

  attach(onPopBack: () => void): void {
    this.detach();
    if (!this.port) return;
    this.listener = () => {
      if (this.depth > 0) this.depth -= 1;
      onPopBack();
    };
    this.port.addPopStateListener(this.listener);
    this.pushStep(0);
  }

  pushStep(stepIndex: number): void {
    if (!this.port) return;
    this.depth += 1;
    this.port.pushState({ __sbcStepFlow: true, stepIndex }, '');
  }

  triggerBack(fallbackBack: () => void): void {
    if (this.port && this.depth > 0) {
      this.port.back();
      return;
    }
    fallbackBack();
  }

  detach(): void {
    const remaining = this.depth;
    if (this.port && this.listener) {
      this.port.removePopStateListener(this.listener);
    }
    this.listener = null;
    this.depth = 0;

    if (!this.port || remaining <= 0) return;
    if (this.port.getState && !isStepFlowHistoryState(this.port.getState())) return;
    if (this.port.go) {
      this.port.go(-remaining);
      return;
    }
    for (let i = 0; i < remaining; i += 1) {
      this.port.back();
    }
  }
}
