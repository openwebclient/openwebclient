import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createErrorManager } from '../../errorManager/index.ts';
import { createErrorTelemetryAdapter, scrubTelemetryText } from '../errorTelemetryAdapter.ts';
import { createObservabilitySinks } from '../observabilitySinks.ts';
import { createOpsSignalsClient } from '../opsSignals/index.ts';

describe('core/telemetry/errorTelemetryAdapter', () => {
  it('preserves 1:1 correlationId and ERR-* parity across ErrorManager -> OpsSignalsClient + ObservabilitySinks', () => {
    const opsSignals = createOpsSignalsClient({ attachBrowserListeners: false });
    const captured: Array<{ error: unknown; context: Record<string, unknown> | undefined }> = [];
    const observabilitySinks = createObservabilitySinks({
      datadogRum: {
        addAction: () => {},
        addError: (error, context) => { captured.push({ error, context }); },
      },
    });

    const telemetryPort = createErrorTelemetryAdapter({ opsSignals, observabilitySinks });
    const errorManager = createErrorManager({
      getCurrentRoute: () => '/player/scifi-007?token=secret123',
      telemetryPort,
    });

    const reported = errorManager.report({ code: 'ERR-NET-001', message: 'Failed https://10.0.0.5:8096/Items' }, 'network');
    assert.ok(reported);

    const snapshot = opsSignals.getSnapshot();
    assert.equal(snapshot.recentEvents.length, 1);
    const ev = snapshot.recentEvents[0];
    assert.equal(ev?.kind, 'runtime_error');
    assert.equal(ev?.name, 'ERR-NET-001');
    assert.equal(ev?.attrs?.['errorCode'], 'ERR-NET-001');
    assert.equal(ev?.attrs?.['correlationId'], reported.correlationId);
    assert.equal(ev?.route?.includes('secret123'), false);

    assert.equal(captured.length, 1);
    assert.equal(captured[0]?.context?.['correlationId'], reported.correlationId);
    assert.equal(captured[0]?.context?.['errorCode'], 'ERR-NET-001');
  });

  it('scrubs URLs, emails, and Bearer/JWT tokens from telemetry text', () => {
    const scrubbed = scrubTelemetryText('user@example.com failed at https://internal:8096/Auth with Bearer abc.def');
    assert.equal(scrubbed.includes('user@example.com'), false);
    assert.equal(scrubbed.includes('internal:8096'), false);
    assert.equal(scrubbed.includes('abc.def'), false);
    assert.equal(scrubTelemetryText('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig'), '[REDACTED_JWT]');
  });
});
