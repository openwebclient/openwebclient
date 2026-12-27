import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createPluginRegistry } from '#core/pluginRegistry';

describe('createPluginRegistry', () => {
  it('should validate descriptors, invoke install/destroy symmetrically, replace duplicates, and catch destroy errors', () => {
    const bus = createEventBus();
    const reg = createPluginRegistry({ eventBus: bus });
    assert.throws(() => Reflect.apply(reg.register, reg, [null]), /must be an object/);
    assert.throws(() => Reflect.apply(reg.register, reg, [{ name: '' }]), /non-empty name/);
    assert.throws(() => Reflect.apply(reg.register, reg, [{ name: 'bad', install: null }]), /install\(\) function/);
    assert.throws(() => Reflect.apply(reg.register, reg, [{ name: 'bad', install() {}, destroy: 'nope' }]), /destroy must be a function/);

    let destroyed = 0;
    const lifecycle: string[] = [];
    reg.register({
      name: 'demo-plugin',
      install: () => { lifecycle.push('install'); },
      destroy: () => { lifecycle.push('destroy'); },
    });
    assert.deepEqual(reg.list(), ['demo-plugin']);

    reg.register({ name: 'p1', install() {}, destroy() { destroyed += 1; } });
    reg.register({
      name: 'p1',
      install() {
        return () => {
          destroyed += 1;
          throw new Error('cleanup boom');
        };
      },
    });

    assert.equal(destroyed, 1);
    assert.deepEqual(reg.list(), ['demo-plugin', 'p1']);
    assert.equal(reg.has('p1'), true);
    assert.equal(reg.unregister('missing'), false);

    reg.destroyAll();
    assert.equal(destroyed, 2);
    assert.equal(reg.has('p1'), false);
    assert.deepEqual(reg.list(), []);
    assert.deepEqual(lifecycle, ['install', 'destroy']);
  });
});
