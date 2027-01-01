import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { TEXT_DIRECTION, createI18n, isTextDirection } from '#core/i18n';

function readProp(value: unknown, key: string): unknown {
  return value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
}

describe('createI18n', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sut: ReturnType<typeof createI18n>;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createI18n({ locale: 'en-US', eventBus });
  });

  it('freezes TEXT_DIRECTION and validates directions via isTextDirection', () => {
    assert.equal(Object.isFrozen(TEXT_DIRECTION), true);
    assert.equal(isTextDirection(TEXT_DIRECTION.LTR), true);
    assert.equal(isTextDirection(TEXT_DIRECTION.RTL), true);
    assert.equal(isTextDirection('ttb'), false);
    assert.equal(isTextDirection(null), false);
  });

  it('should translate keys, switch RTL direction for Arabic, and fall back to key name on missing strings', () => {
    const events: unknown[] = [];
    eventBus.on('i18n:change', (ev) => events.push(ev));

    assert.equal(sut.getDirection(), 'ltr');
    const result = sut.setLocale('ar-SA');

    assert.equal(result.locale, 'ar-SA');
    assert.equal(result.dir, 'rtl');
    assert.equal(sut.getDirection(), 'rtl');
    assert.equal(events.length, 1);
    assert.equal(readProp(events[0], 'dir'), 'rtl');
    assert.equal(sut.t('nonexistent.translation.key'), 'nonexistent.translation.key');
  });

  it('should interpolate tokens, handle plural forms, and register runtime dictionaries', () => {
    const i18n = createI18n({
      locale: 'ar-SA',
      dictionaries: {
        'en-US': { greet: 'Hello {{name}}', 'items.one': '{{count}} item', 'items.other': '{{count}} items' },
        'ar-SA': { greet: 'Marhaba {{name}}' },
      },
    });
    assert.equal(i18n.getDirection(), 'rtl');
    assert.equal(i18n.t('greet', { name: 'Brad' }), 'Marhaba Brad');
    assert.equal(i18n.t('unknown.key'), 'unknown.key');
    assert.equal(i18n.tPlural('items', 1, { count: 1 }), '1 item');
    assert.equal(i18n.tPlural('items', 3, { count: 3 }), '3 items');

    i18n.registerDictionary('fr-FR', { greet: 'Bonjour {{name}}' });
    i18n.setLocale('fr-FR');
    assert.equal(i18n.t('greet', { name: 'Brad' }), 'Bonjour Brad');
  });
});
