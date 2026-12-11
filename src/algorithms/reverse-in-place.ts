import type { AlgorithmDef, ArrayTracer } from '../trace/index.js';

type Input = { values: number[] };

function reverseInPlace(t: ArrayTracer): number[] {
  const a = t.array('a');
  let i = 0;
  let j = a.length - 1;

  const markProgress = () => {
    t.pointer('i', 'a', i < j ? i : null);
    t.pointer('j', 'a', i < j ? j : null);
    t.range('done-left', 'a', 0, i);
    t.range('done-right', 'a', j + 1, a.length);
  };

  markProgress();
  t.line(1);
  while (i < j) {
    t.line(2);
    a.swap(i, j);
    i++;
    j--;
    markProgress();
    t.line(1);
  }
  return a.values();
}

export const reverseInPlaceDef: AlgorithmDef<Input, number[]> = {
  id: 'reverse-in-place',
  name: 'Reverse in place',
  pseudocode: [
    'i = 0, j = n - 1',
    'while i < j',
    '  swap a[i], a[j]',
    '  i = i + 1, j = j - 1',
  ],
  input: [{ name: 'values', kind: 'numberArray' }],
  run: reverseInPlace,
};
