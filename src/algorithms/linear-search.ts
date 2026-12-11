import type { AlgorithmDef } from '../trace/index.js';

type Input = { values: number[]; target: number };

export const linearSearchDef: AlgorithmDef<Input, number> = {
  id: 'linear-search',
  name: 'Linear search',
  pseudocode: [
    'for i from 0 to n-1',
    '  if a[i] == target',
    '    return i',
    'return -1',
  ],
  input: [
    { name: 'values', kind: 'numberArray' },
    { name: 'target', kind: 'number' },
  ],
  defaultInput: { values: [4, -7, 12, 0, 9, 3], target: 9 },
  run(t, { target }) {
    const a = t.array('a');
    t.setVar('target', target);
    for (let i = 0; i < a.length; i++) {
      t.range('checked', 'a', 0, i);
      t.pointer('i', 'a', i);
      t.line(1);
      if (a.compareValue(i, target) === 0) {
        t.line(2);
        return i;
      }
    }
    t.range('checked', 'a', 0, a.length);
    t.pointer('i', 'a', null);
    t.line(3);
    return -1;
  },
};
