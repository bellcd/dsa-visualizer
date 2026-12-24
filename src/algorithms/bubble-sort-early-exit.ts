import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[] };

function bubbleSortEarlyExit(t: ArrayTracer): number[] {
  const a = t.array('a');
  const n = a.length;
  t.setVar('n', n);
  t.range('sorted', 'a', n, n);
  let end = n;
  t.index('end', 'a', end);
  t.line(0);
  t.step();

  for (;;) {
    t.line(1);
    if (end <= 1) break;
    t.step();

    t.setVar('swapped', false);
    t.line(2);
    t.step();
    let swapped = false;

    for (let i = 0; ; i++) {
      t.index('i', 'a', i);
      t.line(3);
      t.step();
      if (i + 1 >= end) break;
      t.line(4);
      if (a.compare(i, i + 1) > 0) {
        t.line(5);
        a.swap(i, i + 1);
        swapped = true;
        t.setVar('swapped', true);
        t.line(6);
        t.step();
      }
    }

    t.range('sorted', 'a', end - 1, n);
    t.line(7);
    t.step();

    t.line(8);
    t.step();
    if (!swapped) {
      t.range('sorted', 'a', 0, n);
      t.line(9);
      t.step();
      t.line(10);
      break;
    }

    end--;
    t.index('end', 'a', end);
    t.line(11);
    t.step();
  }
  return a.values();
}

export const bubbleSortEarlyExitDef: AlgorithmDef<Input, number[]> = {
  id: 'bubble-sort-early-exit',
  name: 'Bubble sort, early exit',
  pseudocode: [
    'end = n',
    'while end > 1',
    '  swapped = false',
    '  for i from 0 to end - 2',
    '    if a[i] > a[i+1]',
    '      swap a[i], a[i+1]',
    '      swapped = true',
    '  mark [end - 1, n) as sorted',
    '  if not swapped',
    '    mark [0, n) as sorted',
    '    stop',
    '  end = end - 1',
  ],
  input: [{ name: 'values', kind: 'numberArray' }],
  complexity: {
    time: [
      {
        label: 'Best case',
        bigO: 'O(n)',
        why: 'On sorted input the first pass compares each neighbouring pair, swaps nothing and stops.',
      },
      {
        label: 'Worst case',
        bigO: 'O(n^2)',
        why: 'On reverse-sorted input every pass swaps, so all n - 1 passes run, each comparing up to n - 1 pairs.',
      },
    ],
    space: [
      {
        label: 'Extra memory',
        bigO: 'O(1)',
        why: 'It swaps items inside the array it was given. It only keeps end, i and swapped.',
      },
    ],
    terms: [{ symbol: 'n', meaning: 'the number of items in the array' }],
  },
  edgeCases: [
    { name: 'Empty', input: { values: [] } },
    { name: 'One item', input: { values: [7] } },
    { name: 'Already sorted', input: { values: [1, 2, 3, 4, 5] } },
    { name: 'Reverse sorted', input: { values: [5, 4, 3, 2, 1] } },
    { name: 'All equal', input: { values: [4, 4, 4, 4] } },
    { name: 'Duplicates', input: { values: [3, 1, 3, 2, 1] } },
  ],
  run: bubbleSortEarlyExit,
};
