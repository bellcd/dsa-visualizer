import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[] };

function showParts(t: ArrayTracer, n: number, end: number) {
  const sortedFrom = end <= 1 ? 0 : end;
  t.range('sorted', 'a', sortedFrom, n);
  t.range('unsorted', 'a', 0, sortedFrom);
}

function bubbleSortEarlyExit(t: ArrayTracer): number[] {
  const a = t.array('a');
  const n = a.length;
  t.setVar('n', n);
  let end = n;
  showParts(t, n, end);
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

    t.line(7);
    t.step();
    if (!swapped) {
      showParts(t, n, 0);
      t.line(8);
      t.step();
      break;
    }

    end--;
    t.index('end', 'a', end);
    showParts(t, n, end);
    t.line(9);
    t.step();
  }
  return a.values();
}

export const bubbleSortEarlyExitDef: AlgorithmDef<Input, number[]> = {
  id: 'bubble-sort-early-exit',
  name: 'Bubble sort, early exit',
  explanation: [
    'Bubble sort splits the array into two parts: an unsorted part on the left and a sorted part on the right. The sorted part starts empty.',
    "Each pass goes through the unsorted part, compares neighbors, and swaps any pair that's out of order. That guarantees the largest unsorted element ends up at the right end of the unsorted part. It then belongs to the sorted part, so after every pass the sorted part grows by one and the unsorted part shrinks by one. Other elements may also move, or bubble, to the right along the way, which is where the name comes from.",
    'This version can also stop early. If a pass makes no swaps, the unsorted part was already in order, so the whole array is sorted.',
  ],
  pseudocode: [
    'end = n',
    'while end > 1',
    '  swapped = false',
    '  for i from 0 to end - 2',
    '    if a[i] > a[i+1]',
    '      swap a[i], a[i+1]',
    '      swapped = true',
    '  if not swapped',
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
  clarifyingQuestions: [
    {
      question: 'Do equal values keep their original order?',
      answer:
        'Yes. It only swaps a pair when the left value is strictly larger, so equal values never pass each other.',
    },
  ],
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
