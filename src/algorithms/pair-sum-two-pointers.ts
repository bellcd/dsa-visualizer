import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[]; target: number };

function pairSumTwoPointers(
  t: ArrayTracer,
  params: Input,
): [number, number] | null {
  const a = t.array('a');
  let lo = 0;
  let hi = a.length - 1;

  t.setVar('n', a.length);
  t.setVar('target', params.target);
  t.index('lo', 'a', lo);
  t.index('hi', 'a', hi);
  t.line(0);
  t.step();
  for (;;) {
    t.line(1);
    t.step();
    if (lo >= hi) break;
    const sum = a.get(lo) + a.get(hi);
    t.setVar('sum', sum);
    t.line(2);
    t.step();
    t.line(3);
    t.note(`a[lo] + a[hi] = ${sum} vs target`);
    const comparison = a.compareValue(lo, params.target - a.get(hi));
    if (comparison === 0) {
      t.line(4);
      return [lo, hi];
    }
    t.line(5);
    t.step();
    if (comparison < 0) {
      lo++;
      t.index('lo', 'a', lo);
      t.line(6);
    } else {
      t.line(7);
      t.step();
      hi--;
      t.index('hi', 'a', hi);
      t.line(8);
    }
    t.step();
  }
  t.line(9);
  return null;
}

export const pairSumTwoPointersDef: AlgorithmDef<
  Input,
  [number, number] | null
> = {
  id: 'pair-sum-two-pointers',
  name: 'Pair sum, two pointers',
  explanation: [
    'This approach finds two elements in a sorted array that add up to a target. It starts with the smallest and largest elements, one at each end.',
    "Each time, it adds the two together. If they equal the target, the pair is found. If the sum is too small, the smaller element can't be part of any remaining pair, because it was just paired with the largest element left. So the left position moves in by one. If the sum is too large, the larger element is ruled out for the same reason, and the right position moves in by one.",
    'Every sum either finds the pair or rules out one element, so one pass through the array is enough. If the two positions meet, no pair adds up to the target. This only works because the array is sorted.',
  ],
  pseudocode: [
    'lo = 0, hi = n - 1',
    'while lo < hi',
    '  sum = a[lo] + a[hi]',
    '  if sum == target',
    '    return [lo, hi]',
    '  else if sum < target',
    '    lo = lo + 1',
    '  else',
    '    hi = hi - 1',
    'return null',
  ],
  input: [
    { name: 'values', kind: 'numberArray', sorted: true },
    { name: 'target', kind: 'number', min: -198, max: 198 },
  ],
  complexity: {
    time: [
      {
        label: 'Worst case',
        bigO: 'O(n)',
        why: 'Each round moves lo up or hi down, so the pointers close the gap by one slot per round and the loop runs at most n - 1 times.',
      },
      {
        label: 'Best case',
        bigO: 'O(1)',
        why: 'When the first and last items already sum to the target, the first comparison returns.',
      },
    ],
    space: [
      {
        label: 'Extra memory',
        bigO: 'O(1)',
        why: 'It only reads the array. The extra memory is the two indices lo and hi, however long the array is.',
      },
    ],
    terms: [{ symbol: 'n', meaning: 'the number of items in the array' }],
  },
  clarifyingQuestions: [
    {
      question: 'Can the array contain duplicate values?',
      answer:
        'Yes. Two equal values at different indices can form a pair, such as 3 and 3 for a target of 6.',
    },
    {
      question: 'Can the same element be used twice?',
      answer:
        "No. The two indices must be different, so a single 4 can't make 8.",
    },
    {
      question: 'What if several pairs add up to the target?',
      answer: 'It returns the first one it finds, not all of them.',
    },
    { question: 'What if no pair does?', answer: 'It returns null.' },
  ],
  edgeCases: [
    { name: 'Empty', input: { values: [], target: 0 } },
    { name: 'One item', input: { values: [4], target: 8 } },
    { name: 'No pair', input: { values: [1, 2, 4, 9], target: 100 } },
    { name: 'Pair at both ends', input: { values: [1, 3, 5, 9], target: 10 } },
    { name: 'Duplicates', input: { values: [3, 3], target: 6 } },
    { name: 'Several pairs', input: { values: [1, 2, 3, 4, 5, 6], target: 7 } },
    { name: 'Negatives', input: { values: [-7, -3, 0, 2, 8], target: -1 } },
    {
      name: 'Moves both pointers',
      input: { values: [1, 2, 4, 7, 11], target: 9 },
    },
  ],
  run: pairSumTwoPointers,
};
