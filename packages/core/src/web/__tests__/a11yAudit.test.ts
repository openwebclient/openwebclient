import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  A11Y_VIOLATION_SEVERITY,
  computeContrastRatio,
  isA11yViolationSeverity,
  runA11yAudit,
  type A11yNodeLike,
} from '#core/web/a11yAudit';

describe('a11yAudit', () => {
  it('freezes A11Y_VIOLATION_SEVERITY and validates values via isA11yViolationSeverity', () => {
    assert.equal(Object.isFrozen(A11Y_VIOLATION_SEVERITY), true);
    assert.equal(isA11yViolationSeverity(A11Y_VIOLATION_SEVERITY.ERROR), true);
    assert.equal(isA11yViolationSeverity(A11Y_VIOLATION_SEVERITY.WARNING), true);
    assert.equal(isA11yViolationSeverity('info'), false);
    assert.equal(isA11yViolationSeverity(null), false);
  });

  it('should compute WCAG 2.1 contrast ratios accurately', () => {
    assert.equal(computeContrastRatio('#ffffff', '#000000'), 21);
    assert.equal(computeContrastRatio('#000', '#000'), 1);
    assert.ok(computeContrastRatio('#f8fafc', '#0f172a') > 15);
  });

  it('should audit DOM and Shadow DOM nodes for img-alt, button-name, duplicate-id, input-label, and main landmark', () => {
    const shadowNodes: A11yNodeLike[] = [
      { tagName: 'img', getAttribute: () => null },
      { tagName: 'button', textContent: '   ', getAttribute: () => null },
    ];
    const docNodes: A11yNodeLike[] = [
      { tagName: 'div', id: 'dup', getAttribute: () => null },
      { tagName: 'div', id: 'dup', getAttribute: () => null },
      { tagName: 'input', getAttribute: (k) => (k === 'type' ? 'text' : null) },
      {
        tagName: 'sbc-card',
        getAttribute: () => null,
        shadowRoot: { querySelectorAll: () => shadowNodes },
      },
    ];

    const report = runA11yAudit(
      { querySelectorAll: () => docNodes },
      { requireMainLandmark: true, includeShadowDom: true },
    );

    assert.equal(report.passed, false);
    assert.equal(report.shadowRootsVisited, 1);
    assert.ok(report.violations.some((v) => v.rule === 'duplicate-id'));
    assert.ok(report.violations.some((v) => v.rule === 'img-alt'));
    assert.ok(report.violations.some((v) => v.rule === 'button-name'));
    assert.ok(report.violations.some((v) => v.rule === 'input-label'));
    assert.ok(report.violations.some((v) => v.rule === 'landmark-main'));

    const clean = runA11yAudit(
      {
        querySelectorAll: () => [
          { tagName: 'main', getAttribute: () => null },
          { tagName: 'button', textContent: 'Play', getAttribute: () => null },
        ],
      },
      { requireMainLandmark: true },
    );
    assert.equal(clean.passed, true);
  });
});
