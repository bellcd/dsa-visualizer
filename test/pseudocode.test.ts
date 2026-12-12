import { describe, expect, test } from 'vitest';
import { inlineBranches } from './pseudocode.js';

describe('inlineBranches', () => {
  test('inlineBranches accepts conditions and bare else lines with their code below', () => {
    const pseudocode = [
      'lo = 0, hi = n - 1',
      'while lo <= hi',
      '  mid = lo + floor((hi - lo) / 2)',
      '  if a[mid] == target',
      '    return mid',
      '  else if a[mid] < target',
      '    lo = mid + 1',
      '  else',
      '    hi = mid - 1',
      '  else:',
      'for i from 0 to n-1',
      '  if a[i] >= a[j] and a[j] != x',
      'return -1',
    ];
    expect(inlineBranches(pseudocode)).toEqual([]);
  });

  test('inlineBranches reports code after else on the same line', () => {
    expect(
      inlineBranches(['  else hi = mid - 1', '  else: hi = hi - 1']),
    ).toEqual(['  else hi = mid - 1', '  else: hi = hi - 1']);
  });

  test('inlineBranches reports code after a colon on a condition line', () => {
    expect(
      inlineBranches([
        '  if equal: return [lo, hi]',
        '  else if less: lo = lo + 1',
      ]),
    ).toEqual(['  if equal: return [lo, hi]', '  else if less: lo = lo + 1']);
  });

  test('inlineBranches reports a then clause', () => {
    expect(inlineBranches(['if a[j] < a[min] then min = j'])).toEqual([
      'if a[j] < a[min] then min = j',
    ]);
  });

  test('inlineBranches reports a return or an assignment on a condition line with no colon', () => {
    expect(
      inlineBranches(['if found return i', 'while x > 0 x = x - 1']),
    ).toEqual(['if found return i', 'while x > 0 x = x - 1']);
  });

  test('inlineBranches reports a trailing if after a statement', () => {
    expect(inlineBranches(['  mark a[lo] placed if lo == hi'])).toEqual([
      '  mark a[lo] placed if lo == hi',
    ]);
  });
});
