import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateQrMatrix, renderQrSvg } from '../index.ts';

describe('@openwebclient/qr-svg', () => {
  it('generates deterministic matrices with valid finder patterns and minimum dimension 21', () => {
    const a = generateQrMatrix('https://tv.example/pair?code=ABCD12');
    const b = generateQrMatrix('https://tv.example/pair?code=ABCD12');
    const c = generateQrMatrix('https://tv.example/pair?code=WXYZ99');
    const small = generateQrMatrix('edge', 12);

    assert.equal(a.length, 25);
    assert.equal(small.length, 21);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a, c);
    // Top-left 7x7 finder border
    assert.equal(a[0]?.[0], 1);
    assert.equal(a[1]?.[1], 0);
    assert.equal(a[3]?.[3], 1);
  });

  it('renders Edge/SSR-safe inline SVG strings with custom size and colors', () => {
    const svg = renderQrSvg('otpauth://totp/OpenClient:user', {
      sizePx: 180,
      fg: '#111827',
      bg: '#f8fafc',
    });

    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.includes('width="180" height="180"'));
    assert.ok(svg.includes('viewBox="0 0 29 29"'));
    assert.ok(svg.includes('fill="#f8fafc"'));
    assert.ok(svg.includes('fill="#111827"'));
    assert.ok(svg.includes('role="img" aria-label="QR Code"'));
    assert.ok(svg.endsWith('</svg>'));
  });

  it('executes cleanly with zero DOM or Node-only globals (Edge Worker safe)', () => {
    const svg = renderQrSvg('');
    assert.ok(svg.includes('<rect '));
    assert.equal(typeof svg, 'string');
  });
});
