import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CONTENT_DETAILS_STYLES } from '../contentDetailsStyles.ts';

describe('discovery/helpers/contentDetailsStyles', () => {
  it('defines hero-band, breadcrumbs, and collection-grid layout rules', () => {
    assert.ok(CONTENT_DETAILS_STYLES.includes('.hero-band'));
    assert.ok(CONTENT_DETAILS_STYLES.includes('.breadcrumbs'));
    assert.ok(CONTENT_DETAILS_STYLES.includes('.collection-grid'));
  });
});
