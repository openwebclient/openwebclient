import type { ServerSwitchController } from '../controllers/serverSwitchController.ts';

const el = <K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  text?: string,
): HTMLElementTagNameMap[K] => {
  const node = doc.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};

/** Renders the custom LAN/Gateway server entry form and `/health` probe trigger. */
export const buildCustomServerForm = (doc: Document, controller: ServerSwitchController): HTMLFormElement => {
  const form = el(doc, 'form');
  form.style.cssText = 'display:grid;gap:.5rem;padding-top:.4rem;border-top:1px solid var(--sbc-border)';

  const nameInput = el(doc, 'input');
  nameInput.placeholder = 'Server name (e.g. Home Jellyfin)';
  nameInput.name = 'serverName';

  const targetInput = el(doc, 'input');
  targetInput.placeholder = 'Server URL (e.g. http://<lan-jellyfin-host>:8096)';
  targetInput.name = 'targetUrl';

  const gatewayInput = el(doc, 'input');
  gatewayInput.placeholder = 'Optional openclient-bridge HTTPS URL';
  gatewayInput.name = 'gatewayUrl';

  const flavorSelect = el(doc, 'select');
  flavorSelect.name = 'flavor';
  flavorSelect.append(el(doc, 'option', 'jellyfin'), el(doc, 'option', 'ott'));

  const formBtns = el(doc, 'div');
  formBtns.style.cssText = 'display:flex;gap:.5rem;flex-wrap:wrap';

  const saveBtn = el(doc, 'button', 'Save & Switch');
  saveBtn.type = 'submit';

  const probeBtn = el(doc, 'button', 'Test Gateway /health');
  probeBtn.type = 'button';
  probeBtn.dataset['action'] = 'probe-gateway';
  formBtns.append(saveBtn, probeBtn);

  const statusLine = el(doc, 'div', controller.getProbeStatus());
  statusLine.dataset['role'] = 'probe-status';
  statusLine.style.cssText = 'font-size:.78rem;color:var(--sbc-text-secondary)';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void controller.saveCustomServer({
      name: nameInput.value,
      targetUrl: targetInput.value,
      gatewayUrl: gatewayInput.value,
      flavor: flavorSelect.value === 'ott' ? 'ott' : 'jellyfin',
    }).then((res) => {
      if (!res.ok && res.error) statusLine.textContent = res.error;
    });
  });

  probeBtn.addEventListener('click', () => {
    void controller.probeActiveGateway();
  });

  form.append(nameInput, targetInput, gatewayInput, flavorSelect, formBtns, statusLine);
  return form;
};
