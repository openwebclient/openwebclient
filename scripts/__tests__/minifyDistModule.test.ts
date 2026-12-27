import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { optimizeDistJs } from '../minifyDistModule.ts';

describe('minifyDistModule (#155)', () => {
  it('compresses local bindings while keeping exports, class/function names, multiline layout, and sourceMappingURL', () => {
    const input = [
      'export class SbcSampleWidget {',
      '    computeValue(longDescriptiveArgOne, longDescriptiveArgTwo) {',
      '        const temporaryAccumulatorValue = longDescriptiveArgOne + longDescriptiveArgTwo;',
      '        if (temporaryAccumulatorValue > 0) {',
      '            return temporaryAccumulatorValue * 2;',
      '        }',
      '        return 0;',
      '    }',
      '}',
      'export function createSampleWidget() {',
      '    return new SbcSampleWidget();',
      '}',
      '//# sourceMappingURL=sample.js.map',
      '',
    ].join('\n');

    const output = optimizeDistJs(input, 'sample.js');
    assert.ok(output.includes('export class SbcSampleWidget'));
    assert.ok(output.includes('export function createSampleWidget'));
    assert.ok(output.includes('//# sourceMappingURL=sample.js.map'));
    assert.ok(output.split('\n').length > 1);
    assert.ok(!output.includes('temporaryAccumulatorValue'));
    assert.ok(output.length < input.length);
  });

  it('fails closed when given invalid JavaScript syntax', () => {
    assert.throws(() => optimizeDistJs('export const broken = (;', 'broken.js'), /optimizeDistJs failed for broken\.js/);
  });
});
