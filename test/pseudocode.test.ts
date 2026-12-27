import { describe, expect, test } from 'vitest';
import type { Step, VarValue } from '../src/trace/index.js';
import {
  indexVariables,
  inlineBranches,
  missingVariables,
  unpointedIndices,
  variablesAlwaysShown,
  variablesSetOn,
} from './pseudocode.js';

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

describe('variablesSetOn', () => {
  test('variablesSetOn reads each assignment on a line, in order', () => {
    expect(variablesSetOn('lo = 0, hi = n - 1')).toEqual(['lo', 'hi']);
  });

  test('variablesSetOn reads compound assignments', () => {
    expect(variablesSetOn('    cur += a[i]')).toEqual(['cur']);
  });

  test('variablesSetOn reads a for loop variable', () => {
    expect(variablesSetOn('for i from 0 to n-1')).toEqual(['i']);
  });

  test('variablesSetOn skips comparisons and array element writes', () => {
    expect(
      [
        'while lo <= hi',
        'if a[mid] == target',
        'if x != y and p >= q',
        'a[i] = x',
      ].flatMap(variablesSetOn),
    ).toEqual([]);
  });
});

describe('variablesAlwaysShown', () => {
  test('variablesAlwaysShown keeps n and the inputs the pseudocode names', () => {
    expect(
      variablesAlwaysShown(
        ['hi = n - 1', 'if a[mid] == target'],
        ['target', 'pivot'],
      ),
    ).toEqual(['n', 'target']);
  });

  test('variablesAlwaysShown leaves out n when the pseudocode never names it', () => {
    expect(variablesAlwaysShown(['compare a[0] with a[1]'], [])).toEqual([]);
  });
});

describe('missingVariables', () => {
  const step = (
    line: number | undefined,
    vars: Record<string, VarValue>,
  ): Step => ({
    operation: { op: 'mark' },
    state: {},
    marks: { pointers: {}, ranges: {}, tags: {}, vars },
    frames: [],
    ...(line === undefined ? {} : { line }),
  });

  test("missingVariables reports a variable a step's line sets but its vars lack, and skips the first step", () => {
    const steps = [
      step(undefined, {}),
      step(0, { n: 3, lo: 0 }),
      step(1, { n: 3, lo: 0, hi: 2 }),
    ];
    expect(
      missingVariables(steps, ['lo = 0, hi = n - 1', 'while lo <= hi'], ['n']),
    ).toEqual(['step 1: hi']);
  });

  test('missingVariables reports an always-shown variable missing on a later step', () => {
    const steps = [step(undefined, {}), step(1, { lo: 0 })];
    expect(missingVariables(steps, ['x', 'while lo <= hi'], ['n'])).toEqual([
      'step 1: n',
    ]);
  });
});

describe('indexVariables', () => {
  test("indexVariables finds binary search's lo, hi and mid, in the order the pseudocode sets them", () => {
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
      'return -1',
    ];
    expect(indexVariables(pseudocode)).toEqual(['lo', 'hi', 'mid']);
  });

  test('indexVariables finds loop variables and variables copied from an index', () => {
    const pseudocode = [
      'for i from 0 to n-2',
      '  min = i',
      '  for j from i+1 to n-1',
      '    if a[j] < a[min]',
      '      min = j',
    ];
    expect(indexVariables(pseudocode)).toEqual(['i', 'min', 'j']);
  });

  test('indexVariables leaves out values read from the array and n', () => {
    const pseudocode = [
      'cur = a[0], best = cur, start = 0',
      'for i from 1 to n-1',
      '  if cur < 0',
      '    cur = a[i]',
      '    start = i',
      '  else',
      '    cur += a[i]',
    ];
    expect(indexVariables(pseudocode)).toEqual(['start', 'i']);
  });

  test('indexVariables finds none in pseudocode without variables', () => {
    expect(indexVariables(['compare a[0] with a[1]'])).toEqual([]);
  });
});

describe('unpointedIndices', () => {
  const step = (
    vars: Record<string, VarValue>,
    pointers: Record<string, number>,
  ): Step => ({
    operation: { op: 'mark' },
    state: {},
    marks: {
      pointers: Object.fromEntries(
        Object.entries(pointers).map(([name, at]) => [
          name,
          { target: 'a', at },
        ]),
      ),
      ranges: {},
      tags: {},
      vars,
    },
    frames: [],
  });

  test('unpointedIndices reports an index variable with no pointer, or a pointer elsewhere', () => {
    const steps = [
      step({ lo: 0, hi: 2, n: 3 }, { lo: 0, hi: 2 }),
      step({ lo: 0, hi: 2 }, { lo: 0 }),
      step({ lo: 1, hi: 2 }, { lo: 0, hi: 2 }),
    ];
    expect(unpointedIndices(steps, ['lo', 'hi', 'mid'])).toEqual([
      'step 1: hi',
      'step 2: lo',
    ]);
  });
});
