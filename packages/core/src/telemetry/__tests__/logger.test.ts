import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createLogger } from '#core/telemetry/logger';

describe('createLogger', () => {
  let logs: Array<{ scope: string; level: string; message: string }>;
  let sut: ReturnType<typeof createLogger>;

  beforeEach(() => {
    logs = [];
    sut = createLogger({
      scope: 'rfc001',
      minLevel: 'debug',
      sinks: [
        (entry) => logs.push(entry),
        () => { throw new Error('broken sink must be isolated'); },
      ],
    });
  });

  it('should isolate failing log sinks and support scoped child loggers', () => {
    const child = sut.child('backend');
    child.warn('quarantined item', { id: 'bad-1' });
    child.error('all corrupt', { count: 2 });

    assert.equal(logs.length, 2);
    assert.equal(logs[0]?.scope, 'rfc001:backend');
    assert.equal(logs[0]?.level, 'warn');
    assert.equal(logs[1]?.level, 'error');
    assert.equal(child.getHistory().length, 2);
  });
});
