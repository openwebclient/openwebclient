import type { ServerProfileEntry } from '@openwebclient/middleware/protocol';
import type { ServerSwitchController } from '../controllers/serverSwitchController.ts';
import { buildCustomServerForm } from './renderServerForm.ts';

const el = <K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  text?: string,
): HTMLElementTagNameMap[K] => {
  const node = doc.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};

const buildProfileRow = (
  doc: Document,
  profile: ServerProfileEntry,
  controller: ServerSwitchController,
): HTMLElement => {
  const row = el(doc, 'div');
  row.style.cssText =
    'display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:.5rem .65rem;border-radius:8px;border:1px solid var(--sbc-border);background:var(--sbc-surface-deep)';

  const meta = el(doc, 'div');
  meta.style.cssText = 'display:grid;gap:.12rem;min-width:0';

  const nameEl = el(doc, 'span', `${profile.name} (${profile.flavor})`);
  nameEl.style.fontWeight = '600';
  nameEl.style.fontSize = '.85rem';

  const urlText = profile.gatewayUrl ? `${profile.targetUrl} via ${profile.gatewayUrl}` : profile.targetUrl;
  const urlEl = el(doc, 'span', urlText);
  urlEl.style.cssText = 'font-size:.74rem;color:var(--sbc-text-muted);overflow:hidden;text-overflow:ellipsis';
  meta.append(nameEl, urlEl);

  const actions = el(doc, 'div');
  actions.style.cssText = 'display:flex;gap:.35rem;flex-shrink:0';

  const switchBtn = el(doc, 'button', profile.active ? 'Active' : 'Switch');
  switchBtn.type = 'button';
  switchBtn.disabled = Boolean(profile.active);
  switchBtn.dataset['switchServer'] = profile.id;
  switchBtn.addEventListener('click', () => {
    void controller.selectServer(profile.id);
  });
  actions.appendChild(switchBtn);

  if (profile.id !== 'demo-jellyfin' && profile.id !== 'demo-ott') {
    const delBtn = el(doc, 'button', 'Remove');
    delBtn.type = 'button';
    delBtn.dataset['removeServer'] = profile.id;
    delBtn.addEventListener('click', () => {
      controller.removeServer(profile.id);
    });
    actions.appendChild(delBtn);
  }

  row.append(meta, actions);
  return row;
};

/** Renders the Runtime Server & LAN Gateway Switcher into `hostEl` using pure DOM primitives. */
export const renderServerSwitcherCard = (
  hostEl: HTMLElement,
  controller: ServerSwitchController,
): void => {
  const doc = hostEl.ownerDocument;
  hostEl.innerHTML = '';

  const card = el(doc, 'section');
  card.className = 'server-switcher-card';
  card.setAttribute('aria-label', 'Runtime Server Switcher');
  card.style.cssText =
    'margin-top:1rem;background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border);border-radius:12px;padding:1.15rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.85rem;max-width:560px';

  const active = controller.getActiveProfile();
  const neg = controller.getNegotiation();

  const header = el(doc, 'div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap';

  const title = el(doc, 'strong', 'Runtime Server & LAN Gateway');
  const badge = el(doc, 'span', `${neg?.mode ?? active?.mode ?? 'direct'} mode`);
  badge.dataset['role'] = 'transport-badge';
  badge.style.cssText =
    'font-size:.75rem;font-weight:700;padding:.2rem .55rem;border-radius:999px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt)';
  header.append(title, badge);
  card.appendChild(header);

  if (neg) {
    const reason = el(doc, 'p', neg.reason);
    reason.style.cssText = 'margin:0;font-size:.8rem;color:var(--sbc-text-secondary)';
    card.appendChild(reason);
  }

  const list = el(doc, 'div');
  list.style.cssText = 'display:grid;gap:.45rem';
  for (const profile of controller.listProfiles()) {
    list.appendChild(buildProfileRow(doc, profile, controller));
  }
  card.appendChild(list);

  card.appendChild(buildCustomServerForm(doc, controller));
  hostEl.appendChild(card);
};
