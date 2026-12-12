import type { AlgorithmDef } from '../trace/index.js';

type Input = { values: number[]; target: number };

export const binarySearchDef: AlgorithmDef<Input, number> = {
  id: 'binary-search',
  name: 'Binary search',
  pseudocode: [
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
        why: 'Each round of the loop halves the candidates between lo and hi, so it runs at most log2(n) + 1 times.',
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
    let hi = a.length - 1;
    t.setVar('n', a.length);
    t.setVar('target', target);
    t.setVar('lo', lo);
    t.setVar('hi', hi);
    t.pointer('lo', 'a', lo);
    t.pointer('hi', 'a', hi);
    t.range('candidates', 'a', lo, hi + 1);
    t.line(0);
    t.step();
    for (;;) {
      t.line(1);
      t.step();
      if (lo > hi) break;
      const mid = lo + Math.floor((hi - lo) / 2);
      t.setVar('mid', mid);
      t.pointer('mid', 'a', mid);
      t.line(2);
      t.step();
      t.line(3);
      const comparison = a.compareValue(mid, target);
      if (comparison === 0) {
        t.line(4);
        return mid;
      }
      t.line(5);
      t.step();
      if (comparison < 0) {
        lo = mid + 1;
        t.setVar('lo', lo);
        t.pointer('lo', 'a', lo);
        t.line(6);
      } else {
        t.line(7);
        t.step();
        hi = mid - 1;
        t.setVar('hi', hi);
        t.pointer('hi', 'a', hi);
        t.line(8);
      }
      t.range('candidates', 'a', lo, hi + 1);
      t.step();
    }
    t.line(9);
    return -1;
  },
};
