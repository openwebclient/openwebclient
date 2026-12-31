import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COMPONENT_REGISTRY,
  registerAllComponents,
  type CustomElementsRegistryLike,
} from '../registry.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

describe('COMPONENT_REGISTRY & registerAllComponents', () => {
  it('should register at least 60 sbc-* components with BaseElement disconnectedCallback', () => {
    const entries = Object.entries(COMPONENT_REGISTRY);
    assert.ok(entries.length >= 60);
    assert.ok(SBC_TAGS.COMPLIANCE_GATE in COMPONENT_REGISTRY);
    assert.ok(SBC_TAGS.ONBOARDING_SPLASH in COMPONENT_REGISTRY);
    assert.ok(SBC_TAGS.PROFILE_CUSTOMIZATION in COMPONENT_REGISTRY);
    assert.ok(SBC_TAGS.RESPONSIVE_IMAGE in COMPONENT_REGISTRY);
    assert.ok(SBC_TAGS.DEVTOOLS_OVERLAY in COMPONENT_REGISTRY);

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
    const preExisting = COMPONENT_REGISTRY[SBC_TAGS.BADGE];
    defined.set(SBC_TAGS.BADGE, preExisting);

    const mockRegistry: CustomElementsRegistryLike = {
      get: (name) => defined.get(name),
      define: (name, ctor) => {
        defined.set(name, ctor);
      },
    };

    const registered = registerAllComponents(mockRegistry);
    assert.equal(registered.includes(SBC_TAGS.BADGE), false);
    assert.equal(registered.length, Object.keys(COMPONENT_REGISTRY).length - 1);
    assert.equal(defined.size, Object.keys(COMPONENT_REGISTRY).length);
  });
});
