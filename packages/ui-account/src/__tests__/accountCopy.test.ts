import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACCOUNT_LABEL_KEY,
  ACCOUNT_LABEL_KEYS,
  DEFAULT_ACCOUNT_LABELS,
  SbcAccountMigration,
  isAccountLabelKey,
  resolveAccountCopy,
} from '@openwebclient/ui-account';
import { createServerSwitcherTemplate, renderServerRowsHtml } from '../account/serverSwitcherDom.ts';
import { mountComponent } from '#test-harness';

describe('accountCopy', () => {
  it('freezes ACCOUNT_LABEL_KEY and DEFAULT_ACCOUNT_LABELS with exhaustive key coverage', () => {
    assert.equal(Object.isFrozen(ACCOUNT_LABEL_KEY), true);
    assert.equal(Object.isFrozen(DEFAULT_ACCOUNT_LABELS), true);
    assert.equal(ACCOUNT_LABEL_KEYS.length > 0, true);

    for (const key of ACCOUNT_LABEL_KEYS) {
      assert.equal(isAccountLabelKey(key), true);
      assert.equal(typeof DEFAULT_ACCOUNT_LABELS[key], 'string');
      assert.equal(DEFAULT_ACCOUNT_LABELS[key].length > 0, true);
      assert.equal(resolveAccountCopy(key), DEFAULT_ACCOUNT_LABELS[key]);
    }

    assert.equal(isAccountLabelKey('account.unknown.key'), false);
    assert.equal(isAccountLabelKey(null), false);
  });

  it('resolves custom translator overrides and falls back to DEFAULT_ACCOUNT_LABELS when undefined', () => {
    const t = (key: string): string | undefined =>
      key === ACCOUNT_LABEL_KEY.SERVERS_CONNECT_CTA ? 'Conectar' : undefined;

    assert.equal(resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_CONNECT_CTA, t), 'Conectar');
    assert.equal(
      resolveAccountCopy(ACCOUNT_LABEL_KEY.SERVERS_REMOVE_CTA, t),
      DEFAULT_ACCOUNT_LABELS[ACCOUNT_LABEL_KEY.SERVERS_REMOVE_CTA],
    );
  });

  it('propagates translator overrides into serverSwitcherDom and SbcAccountMigration', () => {
    const html = createServerSwitcherTemplate((k) =>
      k === ACCOUNT_LABEL_KEY.SERVERS_ADD_CTA ? 'Agregar servidor' : undefined,
    );
    assert.equal(html.includes('Agregar servidor'), true);

    const emptyRows = renderServerRowsHtml([], null, false, (k) =>
      k === ACCOUNT_LABEL_KEY.SERVERS_EMPTY_LIST ? 'Sin servidores' : undefined,
    );
    assert.equal(emptyRows.includes('Sin servidores'), true);

    const { el, root } = mountComponent(SbcAccountMigration);
    el.translator = (k) => (k === ACCOUNT_LABEL_KEY.MIGRATION_SUBMIT_CTA ? 'Fusionar cuenta' : undefined);
    assert.equal(root.innerHTML.includes('Fusionar cuenta'), true);
  });
});
