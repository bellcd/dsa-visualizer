import type { AlgorithmDef } from '../trace/index.js';

type Input = { values: number[]; target: number };

export const binarySearchLeftmostDef: AlgorithmDef<Input, number> = {
  id: 'binary-search-leftmost',
  name: 'Binary search, leftmost',
  pseudocode: [
    'lo = 0, hi = n',
    'while lo < hi',
    '  mid = floor((lo + hi) / 2)',
    '  if a[mid] < target',
    '    lo = mid + 1',
    '  else',
    '    hi = mid',
    'if lo < n and a[lo] == target',
    '  return lo',
    'return -1',
  ],
  input: [
    { name: 'values', kind: 'numberArray', sorted: true },
    { name: 'target', kind: 'number' },
  ],
  defaultInput: { values: [-4, 0, 3, 3, 3, 8, 12, 17], target: 3 },
  run(t, { target }) {
    const a = t.array('a');
    t.setVar('target', target);
    let lo = 0;
    let hi = a.length;
    t.range('candidates', 'a', lo, hi);
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      t.pointer('mid', 'a', mid);
      t.line(3);
      if (a.compareValue(mid, target) < 0) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
      t.range('candidates', 'a', lo, hi);
    }
    t.pointer('mid', 'a', null);
    t.line(7);
    if (lo < a.length && a.compareValue(lo, target) === 0) {
      t.line(8);
      return lo;
    }
    t.line(9);
    return -1;
  },
};
