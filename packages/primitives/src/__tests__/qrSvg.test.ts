import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateQrMatrix, renderQrSvg } from '../qrSvg.ts';

describe('generateQrMatrix & renderQrSvg', () => {
  it('should generate a deterministic 25x25 matrix with corner finder patterns and valid SVG', () => {
    const matrixA = generateQrMatrix('https://activate.example.com/?code=TEST');
    const matrixB = generateQrMatrix('https://activate.example.com/?code=TEST');

    assert.equal(matrixA.length, 25);
    assert.deepEqual(matrixA, matrixB);
    assert.equal(matrixA[0]?.[0], 1);
    assert.equal(matrixA[0]?.[24], 1);
    assert.equal(matrixA[24]?.[0], 1);

    const svg = renderQrSvg('https://activate.example.com/?code=TEST', { sizePx: 120 });
    assert.match(svg, /^<svg /);
    assert.match(svg, /width="120"/);
  });
});
