import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_LOCALES } from '#core/locales';

describe('DEFAULT_LOCALES', () => {
  it('should provide LTR and RTL locale dictionaries with core navigation keys', () => {
    const locales = Object.keys(DEFAULT_LOCALES);
    assert.ok(locales.includes('en-US'));
    assert.ok(locales.includes('ar-SA'));
    assert.ok(locales.includes('ja-JP'));
    assert.equal(DEFAULT_LOCALES['en-US']?.['nav.home'], 'Home');
    assert.equal(DEFAULT_LOCALES['es-419']?.['nav.search'], 'Buscar');
    assert.equal(Object.isFrozen(DEFAULT_LOCALES), true);
  });
});
