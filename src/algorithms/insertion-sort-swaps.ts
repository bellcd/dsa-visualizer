import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[] };

function insertionSortSwaps(t: ArrayTracer): number[] {
  const a = t.array('a');
  const n = a.length;
  t.setVar('n', n);

  for (let i = 0; ; i++) {
    t.index('i', 'a', i);
    t.range('sorted', 'a', 0, i);
    t.range('unsorted', 'a', i, n);
    t.line(0);
    if (i >= n) {
      t.step();
      break;
    }
    t.pointer('key', 'a', null);
    t.step();

    let j = i;
    t.index('j', 'a', j);
    t.pointer('key', 'a', j);
    t.line(1);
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
      t.index('j', 'a', j);
      t.step();
    }
  }
  return a.values();
}

export const insertionSortSwapsDef: AlgorithmDef<Input, number[]> = {
  id: 'insertion-sort-swaps',
  name: 'Insertion sort, adjacent swaps',
  explanation: [
    'Insertion sort splits the array into a sorted part on the left and an unsorted part on the right. The sorted part starts empty.',
    'Each pass takes the first item of the unsorted part and moves it left, one swap at a time, past every neighbor that is larger. It stops when the neighbor to its left is not larger, or when it reaches the front. The item is then in its place within the sorted part, which grows by one.',
    'Nearly sorted input is quick: most items are already in place, so they stop after a single compare and make no swaps.',
  ],
  pseudocode: [
    'for i from 0 to n - 1',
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
        why: 'On sorted input every while check fails at once, so each pass after the first does one compare and no swaps. The first pass has no left neighbor and does none.',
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
  clarifyingQuestions: [
    {
      question: 'Do equal values keep their original order?',
      answer:
        'Yes. It only swaps an item with a strictly larger left neighbor, so equal values never pass each other.',
    },
  ],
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
