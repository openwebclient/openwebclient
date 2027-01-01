import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONNECTION_LABEL_KEY,
  CONNECTION_LABEL_KEYS,
  DEFAULT_CONNECTION_LABELS,
  createBackendConnectionFlowPlugin,
  createJellyfinAuthFlowPlugin,
  isConnectionLabelKey,
  resolveConnectionCopy,
} from '@openwebclient/ui-account';

describe('connectionCopy', () => {
  it('freezes CONNECTION_LABEL_KEY and DEFAULT_CONNECTION_LABELS with exhaustive key coverage', () => {
    assert.equal(Object.isFrozen(CONNECTION_LABEL_KEY), true);
    assert.equal(Object.isFrozen(DEFAULT_CONNECTION_LABELS), true);
    assert.equal(CONNECTION_LABEL_KEYS.length > 0, true);

    for (const key of CONNECTION_LABEL_KEYS) {
      assert.equal(isConnectionLabelKey(key), true);
      assert.equal(typeof DEFAULT_CONNECTION_LABELS[key], 'string');
      assert.equal(DEFAULT_CONNECTION_LABELS[key].length > 0, true);
      assert.equal(resolveConnectionCopy(key), DEFAULT_CONNECTION_LABELS[key]);
    }

    assert.equal(isConnectionLabelKey('connection.unknown.key'), false);
    assert.equal(isConnectionLabelKey(123), false);
  });

  it('applies translator overrides in createBackendConnectionFlowPlugin and createJellyfinAuthFlowPlugin', () => {
    const t = (key: string): string | undefined => {
      if (key === CONNECTION_LABEL_KEY.FLOW_TITLE) return 'Conectar Backend';
      if (key === CONNECTION_LABEL_KEY.JELLYFIN_FLOW_TITLE) return 'Conectar a Jellyfin';
      return undefined;
    };

    const backendPlugin = createBackendConnectionFlowPlugin({ t, onComplete: () => {} });
    assert.equal(backendPlugin.title, 'Conectar Backend');
    assert.equal(backendPlugin.steps[0]?.primaryActionLabel, DEFAULT_CONNECTION_LABELS[CONNECTION_LABEL_KEY.CTA_CONTINUE]);

    const jellyfinPlugin = createJellyfinAuthFlowPlugin({
      t,
      probeServer: () => ({ ok: false, error: 'offline' }),
      authenticatePassword: () => ({ ok: false, error: 'offline' }),
      onAuthenticated: () => {},
    });
    assert.equal(jellyfinPlugin.title, 'Conectar a Jellyfin');
  });
});
