import { minifySync } from 'rolldown/experimental';
import { stripLeadingIndentation } from './distWhitespace.ts';

const SOURCE_MAP_LINE_RE = /^\/\/# sourceMappingURL=.*$/m;

/**
 * Optimizes compiled package JS output using Rolldown compress + local-identifier mangling
 * while preserving class/function names, multiline layout for V8 line coverage, and sourceMap comments.
 */
export const optimizeDistJs = (source: string, fileName = 'module.js'): string => {
  const sourceMapMatch = SOURCE_MAP_LINE_RE.exec(source);
  const result = minifySync(fileName, source, {
    module: true,
    compress: true,
    mangle: { keepNames: { class: true, function: false } },
    codegen: { removeWhitespace: true },
  });

  if (result.errors.length > 0) {
    const firstError = result.errors[0];
    const message = typeof firstError?.message === 'string' ? firstError.message : 'Unknown minification error';
    throw new Error(`optimizeDistJs failed for ${fileName}: ${message}`);
  }

  let optimized = stripLeadingIndentation(result.code, fileName);
  if (sourceMapMatch && !SOURCE_MAP_LINE_RE.test(optimized)) {
    optimized = `${optimized.trimEnd()}\n${sourceMapMatch[0]}\n`;
  }

  return optimized;
};
