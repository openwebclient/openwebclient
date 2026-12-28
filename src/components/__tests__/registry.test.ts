import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COMPONENT_REGISTRY,
  registerAllComponents,
  type CustomElementsRegistryLike,
} from '../registry.ts';

describe('COMPONENT_REGISTRY & registerAllComponents', () => {
  it('should register at least 60 sbc-* components with BaseElement disconnectedCallback', () => {
    const entries = Object.entries(COMPONENT_REGISTRY);
    assert.ok(entries.length >= 60);
    assert.ok('sbc-compliance-gate' in COMPONENT_REGISTRY);
    assert.ok('sbc-onboarding-splash' in COMPONENT_REGISTRY);
    assert.ok('sbc-profile-customization' in COMPONENT_REGISTRY);
    assert.ok('sbc-responsive-image' in COMPONENT_REGISTRY);
    assert.ok('sbc-devtools-overlay' in COMPONENT_REGISTRY);

    for (const [tag, Ctor] of entries) {
      assert.equal(
        typeof Ctor.prototype.disconnectedCallback,
        'function',
        `Expected ${tag} to inherit or implement disconnectedCallback()`,
      );
    }
  });

  it('should define unregistered tags once and return empty list when registry is unavailable', () => {
    assert.deepEqual(registerAllComponents(null), []);

    const defined = new Map<string, CustomElementConstructor>();
    const preExisting = COMPONENT_REGISTRY['sbc-badge'];
    defined.set('sbc-badge', preExisting);

    const mockRegistry: CustomElementsRegistryLike = {
      get: (name) => defined.get(name),
      define: (name, ctor) => {
        defined.set(name, ctor);
      },
    };

    const registered = registerAllComponents(mockRegistry);
    assert.equal(registered.includes('sbc-badge'), false);
    assert.equal(registered.length, Object.keys(COMPONENT_REGISTRY).length - 1);
    assert.equal(defined.size, Object.keys(COMPONENT_REGISTRY).length);
  });
});
