const isTypedElement = <T extends HTMLElement>(el: Element | null): el is T => el !== null;

/** Creates a custom or native element, configures it via callback or property map, appends it to `host`, and returns it. */
export const mountSharedEl = <T extends HTMLElement = HTMLElement>(
  host: { appendChild?(node: T): unknown; append?(...nodes: T[]): void },
  tag: string,
  init?: ((el: T) => void) | Partial<T>,
): T => {
  const el = document.createElement(tag);
  if (!isTypedElement<T>(el)) throw new Error();
  if (typeof init === 'function') init(el);
  else if (init) Object.assign(el, init);
  if (typeof host.appendChild === 'function') host.appendChild(el);
  else host.append?.(el);
  return el;
};

/** Ensures a child element matching `selector` exists inside `host`, creating and appending `tag` when missing. */
export const ensureSharedChildEl = <T extends HTMLElement = HTMLElement>(
  host: { querySelector(selector: string): Element | null; appendChild?(node: T): unknown; append?(...nodes: T[]): void },
  selector: string,
  tag: string,
  init?: ((el: T) => void) | Partial<T>,
): T => {
  const existing = host.querySelector(selector);
  if (isTypedElement<T>(existing)) {
    if (typeof init === 'function') init(existing);
    else if (init) Object.assign(existing, init);
    return existing;
  }
  return mountSharedEl<T>(host, tag, init);
};

/** Escapes HTML text safely without relying on DOM nodes. */
const escapeText = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Renders or updates a standardized `.sbc-panel-header` (`<h1>` + `<p>`) inside `host`. */
export const renderSharedPanelHeader = (
  host: { querySelector?(selector: string): Element | null; appendChild?(node: HTMLElement): unknown; append?(...nodes: HTMLElement[]): void },
  title: string,
  subtitle: string,
  className = 'sbc-panel-header',
): HTMLElement => {
  const existing = host.querySelector?.('.sbc-panel-header, .panel-header, .bmsse-panel-header') ?? null;
  const html = `<h1>${escapeText(title)}</h1><p>${escapeText(subtitle)}</p>`;
  if (isTypedElement<HTMLElement>(existing)) {
    existing.innerHTML = html;
    return existing;
  }
  return mountSharedEl(host, 'div', { className, innerHTML: html });
};
