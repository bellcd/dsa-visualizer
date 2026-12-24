import type { AlgorithmDef } from '../trace/index.js';

type Input = { values: number[]; target: number };

export const linearSearchDef: AlgorithmDef<Input, number> = {
  id: 'linear-search',
  name: 'Linear search',
  explanation: [
    "Linear search looks for a value by checking the items one at a time, from the first to the last. It's the simplest way to search, and it works on any array, sorted or not.",
    "If an item matches, the search stops and reports where it found it. If it reaches the end without a match, the value isn't there. Since it may have to look at every item, a longer array can take proportionally longer.",
  ],
  pseudocode: [
    'for i from 0 to n-1',
    '  if a[i] == target',
    '    return i',
    'return -1',
  ],
  input: [
    { name: 'values', kind: 'numberArray' },
    { name: 'target', kind: 'number' },
  ],
  defaultInput: { values: [4, -7, 12, 0, 9, 3], target: 9 },
  complexity: {
    time: [
      {
        label: 'Best case',
        bigO: 'O(1)',
        why: 'The target is the first item, so the first comparison finds it and the loop stops.',
      },
      {
        label: 'Worst case',
        bigO: 'O(n)',
        why: 'The target is last or absent, so the loop compares every item once.',
      },
    ],
    space: [
      {
        label: 'Extra memory',
        bigO: 'O(1)',
        why: 'It only reads the array. The only extra memory is the index i, however long the array is.',
      },
    ],
    terms: [{ symbol: 'n', meaning: 'the number of items in the array' }],
  },
  edgeCases: [
    { name: 'Empty', input: { values: [], target: 4 } },
    { name: 'One item', input: { values: [7], target: 7 } },
    { name: 'Odd length', input: { values: [2, 8, 5, 1, 6], target: 5 } },
    { name: 'Even length', input: { values: [2, 8, 5, 1], target: 5 } },
    { name: 'Found first', input: { values: [5, 2, 8, 1], target: 5 } },
    { name: 'Found last', input: { values: [2, 8, 1, 5], target: 5 } },
    { name: 'Not found', input: { values: [2, 8, 1, 6], target: 5 } },
    {
      name: 'Duplicates of the target',
      input: { values: [5, 2, 5, 5], target: 5 },
    },
  ],
  run(t, { target }) {
    const a = t.array('a');
    t.setVar('n', a.length);
    t.setVar('target', target);
    for (let i = 0; i < a.length; i++) {
      t.index('i', 'a', i);
      t.range('checked', 'a', 0, i);
      t.line(0);
      t.step();
      t.line(1);
      if (a.compareValue(i, target) === 0) {
        t.line(2);
        return i;
      }
    }
    t.range('checked', 'a', 0, a.length);
    t.index('i', 'a', a.length);
    t.line(0);
    t.step();
    t.line(3);
    return -1;
  },
};
