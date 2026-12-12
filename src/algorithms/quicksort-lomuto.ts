import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[]; pivotChoice: string };

function quicksortLomuto(t: ArrayTracer, input: Input): number[] {
  const a = t.array('a');

  const markPartitioned = (params: {
    lo: number;
    hi: number;
    i: number;
    pivotValue: number;
  }) => {
    const { lo, hi, i, pivotValue } = params;
    t.setVar('pivotValue', pivotValue);
    t.range('part', 'a', lo, hi + 1);
    t.range('le', 'a', lo, i);
    t.pointer('i', 'a', i);
    t.pointer('j', 'a', null);
    t.pointer('pivot', 'a', i);
  };

  const sort = (lo: number, hi: number) => {
    t.enter();
    t.range('part', 'a', lo, hi + 1);
    t.range('le', 'a', lo, lo);
    t.pointer('i', 'a', null);
    t.pointer('j', 'a', null);
    t.pointer('pivot', 'a', null);
    t.setVar('pivotValue', null);
    t.line(0);
    t.step();

    t.line(1);
    if (lo >= hi) {
      if (lo === hi) t.tag('a', lo, 'placed');
      t.step();
      t.exit();
      return;
    }
    t.step();

    if (input.pivotChoice === 'random') {
      t.line(2);
      a.swap(lo + Math.floor(t.rng() * (hi - lo + 1)), hi);
    }

    const pivotValue = a.get(hi);
    let i = lo;
    t.pointer('pivot', 'a', hi);
    t.pointer('i', 'a', i);
    t.setVar('pivotValue', pivotValue);
    t.line(3);
    t.step();

    for (let j = lo; ; j++) {
      t.pointer('j', 'a', j);
      t.line(4);
      t.step();
      if (j >= hi) break;
      t.line(5);
      if (a.compare(j, hi) > 0) continue;
      i++;
      t.pointer('i', 'a', i);
      t.range('le', 'a', lo, i);
      t.line(6);
      a.swap(i - 1, j);
    }

    t.line(7);
    t.tag('a', i, 'placed');
    markPartitioned({ lo, hi, i, pivotValue });
    a.swap(i, hi);

    t.line(8);
    t.step();
    sort(lo, i - 1);
    markPartitioned({ lo, hi, i, pivotValue });
    t.line(9);
    t.step();
    sort(i + 1, hi);
    t.exit();
  };

  sort(0, a.length - 1);
  return a.values();
}

export const quicksortLomutoDef: AlgorithmDef<Input, number[]> = {
  id: 'quicksort-lomuto',
  name: 'Quicksort, Lomuto partition',
  pseudocode: [
    'sort(lo, hi)',
    '  if lo >= hi: mark a[lo] placed if lo == hi, return',
    '  if pivotChoice is random: swap a[random index in lo..hi], a[hi]',
    '  pivot = a[hi], i = lo',
    '  for j from lo to hi - 1',
    '    if a[j] <= pivot',
    '      swap a[i], a[j], i = i + 1',
    '  swap a[i], a[hi], mark a[i] placed',
    '  sort(lo, i - 1)',
    '  sort(i + 1, hi)',
  ],
  input: [
    { name: 'values', kind: 'numberArray' },
    { name: 'pivotChoice', kind: 'choice', options: ['last', 'random'] },
  ],
  defaultInput: { values: [5, 2, 9, 1, 7, 3], pivotChoice: 'last' },
  complexity: {
    time: [
      {
        label: 'Best and average case',
        bigO: 'O(n log n)',
        why: 'When the pivot lands near the middle, each level of recursion scans n items in the for loop and there are about log n levels.',
      },
      {
        label: 'Worst case',
        bigO: 'O(n^2)',
        why: 'With the last item as pivot, sorted input puts the pivot at the end every time, so each call only shrinks the range by one and the for loop scans n, n - 1, n - 2 ... items.',
      },
    ],
    space: [
      {
        label: 'Extra memory',
        bigO: 'O(n)',
        why: 'It partitions inside the array, but the recursion can nest n calls deep when every split is lopsided.',
      },
    ],
    terms: [{ symbol: 'n', meaning: 'the number of items in the array' }],
  },
  edgeCases: [
    { name: 'Empty', input: { values: [], pivotChoice: 'last' } },
    { name: 'One item', input: { values: [7], pivotChoice: 'last' } },
    {
      name: 'Already sorted',
      input: { values: [1, 2, 3, 4, 5], pivotChoice: 'last' },
    },
    {
      name: 'Reverse sorted',
      input: { values: [5, 4, 3, 2, 1], pivotChoice: 'last' },
    },
    { name: 'All equal', input: { values: [4, 4, 4, 4], pivotChoice: 'last' } },
    {
      name: 'Duplicates',
      input: { values: [3, 1, 3, 2, 1, 3], pivotChoice: 'last' },
    },
    {
      name: 'Random pivot',
      input: { values: [6, 2, 8, 4, 1, 9], pivotChoice: 'random' },
    },
  ],
  run: quicksortLomuto,
};
