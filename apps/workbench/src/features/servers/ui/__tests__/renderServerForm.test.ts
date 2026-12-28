import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asDomDouble, MockElement } from '#test-harness';
import { createServerSwitchController } from '../../controllers/serverSwitchController.ts';
import { buildCustomServerForm } from '../renderServerForm.ts';

class FormMockNode extends MockElement {
  override children: FormMockNode[] = [];
  dataset: Record<string, string> = {};
  ownerDocument: { createElement(tag: string): FormMockNode };
  placeholder = '';
  name = '';

  constructor(
    tagName: string,
    ownerDocument: { createElement(tag: string): FormMockNode },
  ) {
    super(tagName);
    this.ownerDocument = ownerDocument;
  }

  append(...nodes: FormMockNode[]): void {
    this.children.push(...nodes);
  }
}

describe('workbench/features/servers/renderServerForm', () => {
  it('validates custom server submission and runs gateway /health probe', async () => {
    const doc = {
      createElement(tag: string): FormMockNode {
        return new FormMockNode(tag, doc);
      },
    };

    const controller = createServerSwitchController({
      storage: null,
      pageOrigin: 'https://openwebclient-workbench.web.app',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            ok: true,
            service: 'openclient-bridge',
            version: '0.1.0',
            targetOrigin: 'http://127.0.0.1:8096',
            uptimeMs: 12,
            circuitState: 'closed',
            features: ['http-range', 'hls-rewrite', 'dash-rewrite', 'ws-proxy', 'pna'],
          }),
          { status: 200 },
        ),
    });

    const form = buildCustomServerForm(asDomDouble<Document>(doc), controller);
    const formNode = asDomDouble<FormMockNode>(form);
    const targetInput = formNode.children.find((c) => c.name === 'targetUrl');
    const gatewayInput = formNode.children.find((c) => c.name === 'gatewayUrl');
    const nameInput = formNode.children.find((c) => c.name === 'serverName');
    assert.ok(targetInput && gatewayInput && nameInput);

    nameInput.value = 'Bridge Test';
    targetInput.value = 'http://127.0.0.1:8096';
    gatewayInput.value = 'https://bridge.example.invalid';
    formNode.dispatchEvent({ type: 'submit' });
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(controller.getActiveProfile()?.name, 'Bridge Test');

    const btnsRow = formNode.children[4];
    const probeBtn = btnsRow?.children.find((c) => c.dataset['action'] === 'probe-gateway');
    assert.ok(probeBtn);
    probeBtn.click();
    await new Promise((r) => setTimeout(r, 0));
    assert.match(controller.getProbeStatus(), /Gateway healthy/);
  });
});
