// PROTOTYPE for VS-104. Stands in for VS-114 so the layouts can show a call stack.
import type { AlgorithmDef, ArrayTracer, VarValue } from '../../trace/index.js';

export type Frame = {
  call: string;
  line: number;
  vars: Array<[string, VarValue]>;
};

let recorded: Frame[][] = [];
export function lastFrames(): Frame[][] {
  return recorded;
}

type Local = { call: string; line: number; start: number; i?: number };

function run(t: ArrayTracer, _input: { values: number[] }) {
  const a = t.array('a');
  const n = a.length;
  const found: number[][] = [];
  const stack: Local[] = [];
  let mainLine = 0;
  recorded = [[{ call: 'main', line: 0, vars: [] }]];
  const snapshot = () => {
    recorded.push([
      { call: 'main', line: mainLine, vars: [] },
      ...stack.map((frame) => ({
        call: frame.call,
        line: frame.line,
        vars: [
          ['start', frame.start],
          ...(frame.i === undefined ? [] : [['i', frame.i]]),
        ] as Array<[string, VarValue]>,
      })),
    ]);
  };
  const show = () => {
    const top = stack.at(-1);
    t.pointer('start', 'a', top?.start ?? null);
    t.pointer('i', 'a', top?.i ?? null);
    if (top === undefined) {
      t.clearRange('fixed');
      t.clearRange('still to place');
    } else {
      t.range('fixed', 'a', 0, top.start);
      t.range('still to place', 'a', top.start, n);
    }
  };
  const at = (line: number, record: () => void) => {
    const top = stack.at(-1);
    if (top === undefined) mainLine = line;
    else top.line = line;
    t.line(line);
    show();
    record();
    snapshot();
  };
  const permute = (start: number) => {
    const me: Local = { call: `permute(${start})`, line: 1, start };
    stack.push(me);
    at(1, () => t.step());
    at(2, () => t.step());
    if (start === n) {
      found.push(a.values());
      t.setVar('found', found.length);
      at(3, () => t.step());
      stack.pop();
      return;
    }
    for (let i = start; i < n; i++) {
      me.i = i;
      at(4, () => t.step());
      at(5, () => a.swap(start, i));
      at(6, () => t.step());
      permute(start + 1);
      at(6, () => t.step());
      at(7, () => a.swap(start, i));
    }
    stack.pop();
  };
  t.setVar('n', n);
  t.setVar('found', 0);
  at(0, () => t.step());
  permute(0);
  at(0, () => t.step());
  snapshot();
  return found;
}

export const permutationsDef: AlgorithmDef<{ values: number[] }, number[][]> = {
  id: 'proto-permutations',
  name: 'Permutations, backtracking',
  explanation: [
    'A permutation is one ordering of the items. This finds all of them by filling the array one slot at a time, from the left.',
    'Each call owns one slot. It tries every item that is still free in that slot, and for each one calls itself to fill the rest.',
    'When the call comes back, the swap is undone, so the array looks the way it did before. That undo is the backtracking.',
  ],
  pseudocode: [
    'permute(0)',
    'function permute(start)',
    '  if start == n',
    '    output a, return',
    '  for i from start to n - 1',
    '    swap a[start], a[i]',
    '    permute(start + 1)',
    '    swap a[start], a[i]',
  ],
  input: [{ name: 'values', kind: 'numberArray', maxItems: 4 }],
  defaultInput: { values: [3, 5, 8] },
  edgeCases: [
    { name: 'Empty', input: { values: [] } },
    { name: 'One item', input: { values: [7] } },
    { name: 'Duplicates', input: { values: [2, 2, 6] } },
  ],
  complexity: {
    time: [
      {
        label: 'Every case',
        bigO: 'O(n * n!)',
        why: 'There are n! orderings, and writing each one out takes n steps.',
      },
    ],
    space: [
      {
        label: 'Call stack',
        bigO: 'O(n)',
        why: 'There is one waiting call for each slot already filled.',
      },
    ],
    terms: [{ symbol: 'n', meaning: 'the number of items in the array' }],
  },
  clarifyingQuestions: [
    {
      question: 'What happens with repeated values?',
      answer:
        'Each copy counts as its own item, so some orderings look the same.',
    },
  ],
  run,
};
