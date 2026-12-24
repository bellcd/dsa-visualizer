import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[] };

function reverseInPlace(t: ArrayTracer): number[] {
  const a = t.array('a');
  let i = 0;
  let j = a.length - 1;

  const markProgress = () => {
    t.index('i', 'a', i);
    t.index('j', 'a', j);
    t.range('done-left', 'a', 0, i);
    t.range('done-right', 'a', j + 1, a.length);
  };

  t.setVar('n', a.length);
  markProgress();
  t.line(0);
  t.step();
  for (;;) {
    t.line(1);
    if (i >= j) break;
    t.step();
    t.line(2);
    a.swap(i, j);
    i++;
    j--;
    markProgress();
    t.line(3);
    t.step();
  }
  return a.values();
}

export const reverseInPlaceDef: AlgorithmDef<Input, number[]> = {
  id: 'reverse-in-place',
  name: 'Reverse in place',
  explanation: [
    'Reversing in place turns an array around without making a second array. It works from both ends toward the middle.',
    "It swaps the first item with the last, then the second with the second to last, and so on. Each swap puts two items where they belong in the reversed array. When the two ends meet in the middle, every item has been placed. A middle item in an odd-length array stays where it is, since it's already in its final spot.",
  ],
  pseudocode: [
    'i = 0, j = n - 1',
    'while i < j',
    '  swap a[i], a[j]',
    '  i = i + 1, j = j - 1',
  ],
  input: [{ name: 'values', kind: 'numberArray' }],
  complexity: {
    time: [
      {
        label: 'Every input',
        bigO: 'O(n)',
        why: 'The loop runs floor(n / 2) times, once for each pair of items, and each round does one check, one swap and two pointer moves.',
      },
    ],
    space: [
      {
        label: 'Extra memory',
        bigO: 'O(1)',
        why: 'It swaps items inside the array it was given. The only extra memory is the two indices i and j, however long the array is.',
      },
    ],
    terms: [{ symbol: 'n', meaning: 'the number of items in the array' }],
  },
  edgeCases: [
    { name: 'Empty', input: { values: [] } },
    { name: 'One item', input: { values: [7] } },
    { name: 'Two items', input: { values: [3, 8] } },
    { name: 'Odd length', input: { values: [1, 2, 3, 4, 5] } },
    { name: 'Even length', input: { values: [1, 2, 3, 4, 5, 6] } },
    { name: 'Palindrome', input: { values: [3, 6, 9, 6, 3] } },
    { name: 'All equal', input: { values: [5, 5, 5, 5] } },
  ],
  run: reverseInPlace,
};
