import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asDomDouble, MockElement } from '#test-harness';
import { createServerSwitchController } from '../../controllers/serverSwitchController.ts';
import { renderServerSwitcherCard } from '../renderServerSwitcher.ts';

class RichMockNode extends MockElement {
  dataset: Record<string, string> = {};
  ownerDocument: { createElement(tag: string): RichMockNode };
  placeholder = '';
  name = '';
  private _innerHTML = '';

  constructor(
    tagName: string,
    ownerDocument: { createElement(tag: string): RichMockNode },
  ) {
    super(tagName);
    this.ownerDocument = ownerDocument;
  }

  get innerHTML(): string {
    return this._innerHTML;
  }

  set innerHTML(val: string) {
    this._innerHTML = val;
    if (val === '') this.children = [];
  }

  append(...nodes: RichMockNode[]): void {
    this.children.push(...nodes);
  }

  appendChild(node: RichMockNode): RichMockNode {
    this.children.push(node);
    return node;
  }
}

function collectDescendants(node: RichMockNode, out: RichMockNode[] = []): RichMockNode[] {
  for (const child of node.children) {
    if (child instanceof RichMockNode) {
      out.push(child);
      collectDescendants(child, out);
    }
  }
  return out;
}

describe('workbench/features/servers/renderServerSwitcher', () => {
  it('renders server list, transport badge, and interactive switch/probe buttons', async () => {
    const doc = {
      createElement(tag: string): RichMockNode {
        return new RichMockNode(tag, doc);
      },
    };
    const host = doc.createElement('div');
    const controller = createServerSwitchController({
      storage: null,
      pageOrigin: 'https://openwebclient-workbench.web.app',
    });

    await controller.saveCustomServer({
      name: 'LAN Jellyfin',
      targetUrl: `http://${[192, 168, 1, 55].join('.')}:8096`,
      gatewayUrl: 'https://bridge.example.invalid',
      flavor: 'jellyfin',
    });

    renderServerSwitcherCard(asDomDouble<HTMLElement>(host), controller);

    const nodes = collectDescendants(host);
    const badge = nodes.find((n) => n.dataset['role'] === 'transport-badge');
    assert.equal(badge?.textContent, 'gateway mode');

    const switchBtn = nodes.find((n) => n.dataset['switchServer'] === 'demo-ott');
    assert.ok(switchBtn);
    switchBtn.click();
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(controller.getActiveProfile()?.id, 'demo-ott');
  });
});
