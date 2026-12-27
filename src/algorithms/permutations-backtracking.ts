import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[] };

const OUTER_CALL_LINE = 0;
const CALL_LINE = 7;

function permutations(t: ArrayTracer): number[][] {
  const a = t.array('a');
  const n = a.length;
  const results: number[][] = [];

  const permute = (start: number): void => {
    t.range('fixed', 'a', 0, start);
    t.line(2);
    t.step();
    if (start === n) {
      results.push(a.values());
      t.setGlobalVar('found', results.length);
      t.note(`found ${a.values().join(', ')}`);
      t.line(3);
      t.step();
      t.line(4);
      t.step();
      return;
    }
    let i = start;
    for (;;) {
      t.index('i', 'a', i);
      t.line(5);
      t.step();
      if (i >= n) break;
      t.line(6);
      a.swap(start, i);
      t.call(
        {
          name: 'permute',
          args: [{ name: 'start', value: start + 1, indexOf: 'a' }],
          callLine: CALL_LINE,
          headerLine: 1,
        },
        () => {
          permute(start + 1);
        },
      );
      t.line(8);
      a.swap(start, i);
      i++;
    }
  };

  t.setVar('n', n);
  t.setGlobalVar('found', 0);
  t.call(
    {
      name: 'permute',
      args: [{ name: 'start', value: 0, indexOf: 'a' }],
      callLine: OUTER_CALL_LINE,
      headerLine: 1,
    },
    () => {
      permute(0);
    },
  );
  return results;
}

export const permutationsBacktrackingDef: AlgorithmDef<Input, number[][]> = {
  id: 'permutations-backtracking',
  name: 'Permutations, backtracking',
  explanation: [
    'To list every ordering of some items, choose one of them for the first position. Then find every ordering of the items left over, and put the choice back before trying the next item in that position.',
    'Each choice splits the problem into a smaller one of the same kind, so the same steps repeat until no items are left to place. At that point the arrangement is complete and gets written down.',
  ],
  pseudocode: [
    'permute(0)',
    'function permute(start)',
    '  if start == n',
    '    add a copy of a to results',
    '    return',
    '  for i from start to n - 1',
    '    swap a[start], a[i]',
    '    permute(start + 1)',
    '    swap a[start], a[i]',
  ],
  input: [{ name: 'values', kind: 'numberArray', maxItems: 5 }],
  complexity: {
    time: [
      {
        label: 'Every input',
        bigO: 'O(n * n!)',
        why: 'There are n! orderings, and each one costs about n swaps and calls on the way down to it, plus a copy of n items.',
      },
    ],
    space: [
      {
        label: 'Extra memory',
        bigO: 'O(n)',
        why: 'The calls nest at most n + 1 deep, and each holds only start and i. The list of results is not counted.',
      },
    ],
    terms: [{ symbol: 'n', meaning: 'the number of items in the array' }],
  },
  clarifyingQuestions: [
    {
      question: 'What if some values are equal?',
      answer:
        'The algorithm treats equal values as different items, so equal orderings appear more than once. Three equal items give 6 results, all the same.',
    },
    {
      question: 'Is the input array changed?',
      answer:
        'Only while it runs. Every swap is undone when its call returns, so the array ends in its original order.',
    },
  ],
  edgeCases: [
    { name: 'Empty', input: { values: [] } },
    { name: 'One item', input: { values: [7] } },
    { name: 'Two items', input: { values: [1, 2] } },
    { name: 'Three items', input: { values: [1, 2, 3] } },
    { name: 'Five items', input: { values: [5, 4, 3, 2, 1] } },
    { name: 'Duplicates', input: { values: [2, 2, 3] } },
  ],
  run: permutations,
};
