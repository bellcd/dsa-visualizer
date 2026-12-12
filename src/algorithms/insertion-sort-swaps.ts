import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[] };

function insertionSortSwaps(t: ArrayTracer): number[] {
  const a = t.array('a');

  for (let i = 1; ; i++) {
    t.line(0);
    t.range('sorted', 'a', 0, Math.min(i, a.length));
    if (i >= a.length) {
      t.step();
      break;
    }
    t.pointer('key', 'a', null);
    t.step();

    let j = i;
    t.line(1);
    t.pointer('key', 'a', j);
    t.step();

    for (;;) {
      t.line(2);
      if (j === 0) {
        t.step();
        break;
      }
      if (a.compare(j - 1, j) <= 0) break;

      t.line(3);
      // NOTE: The key moves with its item, so the pointer shifts in the swap's own step.
      t.pointer('key', 'a', j - 1);
      a.swap(j - 1, j);

      t.line(4);
      j--;
      t.step();
    }
  }
  return a.values();
}

export const insertionSortSwapsDef: AlgorithmDef<Input, number[]> = {
  id: 'insertion-sort-swaps',
  name: 'Insertion sort, adjacent swaps',
  pseudocode: [
    'for i from 1 to n - 1',
    '  j = i',
    '  while j > 0 and a[j - 1] > a[j]',
    '    swap a[j - 1], a[j]',
    '    j = j - 1',
  ],
  input: [{ name: 'values', kind: 'numberArray' }],
  complexity: {
    time: [
      {
        label: 'Best case',
        bigO: 'O(n)',
        why: 'On sorted input every while check fails at once, so each of the n - 1 passes does one compare and no swaps.',
      },
      {
        label: 'Worst case',
        bigO: 'O(n^2)',
        why: 'On reverse-sorted input each item swaps all the way to the front, so the passes do 1 + 2 + ... + (n - 1) swaps.',
      },
      {
        label: 'Average case',
        bigO: 'O(n^2)',
        why: 'On random input about half of the pairs are inverted, and each swap removes exactly one inversion.',
      },
    ],
    space: [
      {
        label: 'Extra memory',
        bigO: 'O(1)',
        why: 'It swaps items inside the array it was given. The only extra memory is the two indices i and j.',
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
    { name: 'Duplicates', input: { values: [3, 1, 3, 2, 1, 3] } },
  ],
  run: insertionSortSwaps,
};
