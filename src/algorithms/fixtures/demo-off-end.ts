import type { AlgorithmDef } from '../../trace/index.js';

type Input = { values: number[] };

export const demoOffEndDef: AlgorithmDef<Input, number[]> = {
  id: 'demo-off-end',
  name: 'Demo: off the end',
  pseudocode: ['compare a[0] with a[1]', 'move i past the last slot'],
  input: [{ name: 'values', kind: 'numberArray', minItems: 3, maxItems: 8 }],
  defaultInput: { values: [4, 7, 2] },
  run(t, input) {
    const a = t.array('a');
    t.line(0);
    t.pointer('i', 'a', 0);
    a.compare(0, 1);
    t.line(1);
    t.pointer('i', 'a', input.values.length);
    t.step();
    return a.values();
  },
};
