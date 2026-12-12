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
    '  else hi = mid',
    'if lo < n and a[lo] == target',
    '  return lo',
    'return -1',
  ],
  input: [
    { name: 'values', kind: 'numberArray', sorted: true },
    { name: 'target', kind: 'number' },
  ],
  complexity: {
    time: [
      {
        label: 'Every input',
        bigO: 'O(log n)',
        why: 'Each round of the loop halves the candidates between lo and hi, so it runs at most log2(n) + 1 times, plus one final compare.',
      },
    ],
    space: [
      {
        label: 'Extra memory',
        bigO: 'O(1)',
        why: 'It only keeps the indices lo, hi and mid and the target, however long the array is.',
      },
    ],
    terms: [{ symbol: 'n', meaning: 'the number of items in the array' }],
  },
  edgeCases: [
    { name: 'Empty', input: { values: [], target: 3 } },
    {
      name: 'Target below every item',
      input: { values: [4, 6, 9, 12], target: 1 },
    },
    {
      name: 'Target above every item',
      input: { values: [4, 6, 9, 12], target: 20 },
    },
    {
      name: 'Absent from the middle',
      input: { values: [2, 4, 8, 10], target: 6 },
    },
    {
      name: 'Every item equals the target',
      input: { values: [5, 5, 5, 5, 5], target: 5 },
    },
    {
      name: 'Found at the last index',
      input: { values: [1, 3, 5, 7, 9], target: 9 },
    },
  ],
  defaultInput: { values: [-4, 0, 3, 3, 3, 8, 12, 17], target: 3 },
  run(t, { target }) {
    const a = t.array('a');
    let lo = 0;
    let hi = a.length;
    t.setVar('target', target);
    t.range('candidates', 'a', lo, hi);
    t.line(0);
    t.step();
    for (;;) {
      t.line(1);
      t.step();
      if (lo >= hi) break;
      const mid = Math.floor((lo + hi) / 2);
      t.pointer('mid', 'a', mid);
      t.line(2);
      t.step();
      t.line(3);
      if (a.compareValue(mid, target) < 0) {
        lo = mid + 1;
        t.range('candidates', 'a', lo, hi);
        t.line(4);
      } else {
        hi = mid;
        t.range('candidates', 'a', lo, hi);
        t.line(5);
      }
      t.step();
    }
    t.line(6);
    if (lo < a.length) {
      if (a.compareValue(lo, target) === 0) {
        t.line(7);
        return lo;
      }
    } else {
      t.step();
    }
    t.line(8);
    return -1;
  },
};
