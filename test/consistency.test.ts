import { describe, expect, test } from 'vitest';
import { demoSwapDef } from '../src/algorithms/fixtures/demo-swap.js';
import { type AlgorithmDef, type Trace, trace } from '../src/trace/index.js';
import { checkConsistency } from './consistency.js';

const good = (): Trace => trace(demoSwapDef, { values: [5, 1, 4, 2, 3] });

const broken = (mutate: (t: Trace) => void): string[] => {
  const t = good();
  mutate(t);
  return checkConsistency(t);
};

function stepAt(t: Trace, i: number) {
  const step = t.steps[i];
  if (step === undefined) throw new Error(`no step ${i}`);
  return step;
}

function itemsAt(t: Trace, i: number) {
  const s = stepAt(t, i).state.a;
  if (s?.kind !== 'array') throw new Error('no array');
  return s.items;
}

function itemAt(t: Trace, i: number, k: number) {
  const item = itemsAt(t, i)[k];
  if (item === undefined) throw new Error('no item');
  return item;
}

describe('checkConsistency', () => {
  test('checkConsistency accepts a sound trace', () => {
    expect(checkConsistency(good())).toEqual([]);
  });

  test('checkConsistency reports a wrong state', () => {
    const problems = broken((t) => {
      itemAt(t, 2, 0).value = 12345;
    });
    expect(problems).toEqual([
      'step 2: state is not the previous state plus the operation',
      'step 3: state is not the previous state plus the operation',
    ]);
  });

  test('checkConsistency reports a duplicate id', () => {
    const problems = broken((t) => {
      itemAt(t, 1, 1).id = itemAt(t, 1, 0).id;
    });
    expect(problems).toEqual([
      'step 1: state is not the previous state plus the operation',
      "step 1: duplicate id in 'a'",
      'step 1: ids are not a permutation of the initial ids',
      'step 2: state is not the previous state plus the operation',
    ]);
  });

  test('checkConsistency reports ids that are not a permutation when no set happened', () => {
    const problems = broken((t) => {
      t.steps = t.steps.slice(0, 2).concat(t.steps.slice(t.steps.length - 1));
      t.stats = { compares: 1, swaps: 0, sets: 0 };
      itemAt(t, 1, 0).id = 99;
    });
    expect(problems).toEqual([
      'step 1: state is not the previous state plus the operation',
      'step 1: ids are not a permutation of the initial ids',
      'step 2: state is not the previous state plus the operation',
      'step 2: ids are not a permutation of the initial ids',
    ]);
  });

  test('checkConsistency reports a pointer two past the end', () => {
    const problems = broken((t) => {
      stepAt(t, 1).marks.pointers.i = { target: 'a', at: 6 };
    });
    expect(problems).toEqual(["step 1: pointer 'i' is out of bounds"]);
  });

  test('checkConsistency reports a pointer two before the start', () => {
    const problems = broken((t) => {
      stepAt(t, 1).marks.pointers.i = { target: 'a', at: -2 };
    });
    expect(problems).toEqual(["step 1: pointer 'i' is out of bounds"]);
  });

  test('checkConsistency accepts a pointer one slot past either end', () => {
    const problems = broken((t) => {
      stepAt(t, 1).marks.pointers.i = { target: 'a', at: 5 };
      stepAt(t, 1).marks.pointers.j = { target: 'a', at: -1 };
    });
    expect(problems).toEqual([]);
  });

  test('checkConsistency reports a tag one past the end, since only pointers may sit off the ends', () => {
    const problems = broken((t) => {
      stepAt(t, 1).marks.tags.visited = [
        { target: 'a', at: 5, tag: 'visited' },
      ];
    });
    expect(problems).toEqual(["step 1: tag 'visited' is out of bounds"]);
  });

  test('checkConsistency reports an out-of-bounds range', () => {
    const problems = broken((t) => {
      stepAt(t, 1).marks.ranges.sorted = { target: 'a', from: 2, to: 6 };
    });
    expect(problems).toEqual(["step 1: range 'sorted' is out of bounds"]);
  });

  test('checkConsistency reports a missing done', () => {
    const problems = broken((t) => {
      t.steps.pop();
    });
    expect(problems).toEqual(['last step is not done']);
  });

  test('checkConsistency reports wrong stats', () => {
    const problems = broken((t) => {
      t.stats.compares = 7;
    });
    expect(problems).toEqual(['stats.compares is 7, counted 2']);
  });

  test('checkConsistency reports a missing init', () => {
    const problems = broken((t) => {
      stepAt(t, 0).operation = { op: 'mark' };
    });
    expect(problems).toEqual(['first step is not init']);
  });

  test('checkConsistency reports a trace that does not round-trip through JSON', () => {
    const problems = broken((t) => {
      stepAt(t, 1).note = undefined;
    });
    expect(problems).toEqual(['trace does not round-trip through JSON']);
  });
});

describe('checkConsistency lines', () => {
  type Def = AlgorithmDef<{ values: number[] }, number[]>;

  const linelessDef = (): Def => ({
    id: 'lineless',
    name: 'Lineless',
    pseudocode: ['compare a[0] with a[1]', 'swap a[0], a[1]'],
    input: [{ name: 'values', kind: 'numberArray', minItems: 2, maxItems: 2 }],
    run(t) {
      const a = t.array('a');
      a.compare(0, 1);
      t.line(1);
      a.swap(0, 1);
      return a.values();
    },
  });

  const pastEndDef = (): Def => ({
    ...linelessDef(),
    id: 'past-end',
    run(t) {
      const a = t.array('a');
      t.line(0);
      a.compare(0, 1);
      t.line(2);
      a.swap(0, 1);
      return a.values();
    },
  });

  test('checkConsistency reports a step of a real algorithm that has no line', () => {
    const problems = checkConsistency(trace(linelessDef(), { values: [2, 1] }));
    expect(problems).toEqual(['step 1: has no line']);
  });

  test('checkConsistency reports a line index equal to the pseudocode length', () => {
    const problems = checkConsistency(trace(pastEndDef(), { values: [2, 1] }));
    expect(problems).toEqual([
      'step 2: line 2 is not in the pseudocode (2 lines)',
      'step 3: line 2 is not in the pseudocode (2 lines)',
    ]);
  });

  test('checkConsistency reports a negative line', () => {
    const problems = broken((t) => {
      stepAt(t, 1).line = -1;
    });
    expect(problems).toEqual([
      'step 1: line -1 is not in the pseudocode (4 lines)',
    ]);
  });

  test('checkConsistency does not ask the init step for a line', () => {
    const problems = broken((t) => {
      delete stepAt(t, 0).line;
    });
    expect(problems).toEqual([]);
  });
});
