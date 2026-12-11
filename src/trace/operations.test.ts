import { describe, expect, test } from 'vitest';
import { type AlgorithmDef, trace } from './index.js';
import {
  applyOperation,
  sign,
  slotProblem,
  slotsTouched,
  statKey,
  statsAfterStep,
} from './operations.js';
import type { Operation, State } from './types.js';

const state = (): State => ({
  a: {
    kind: 'array',
    items: [
      { id: 0, value: 5 },
      { id: 1, value: 2 },
      { id: 2, value: 5 },
    ],
  },
  b: { kind: 'array', items: [{ id: 3, value: 9 }] },
});

const apply = (op: Operation, next = 10) =>
  applyOperation(state(), op, () => next);

describe('applyOperation', () => {
  test('applyOperation swap exchanges two items, ids travelling with them', () => {
    expect(apply({ op: 'swap', target: 'a', i: 0, j: 1 })).toEqual({
      ok: true,
      state: {
        a: {
          kind: 'array',
          items: [
            { id: 1, value: 2 },
            { id: 0, value: 5 },
            { id: 2, value: 5 },
          ],
        },
        b: state().b,
      },
    });
  });

  test('applyOperation swap of a slot with itself changes nothing', () => {
    expect(apply({ op: 'swap', target: 'a', i: 1, j: 1 })).toEqual({
      ok: true,
      state: state(),
    });
  });

  test('applyOperation set writes the value under the minted id', () => {
    expect(
      apply({ op: 'set', target: 'a', i: 2, value: 7, prev: 5 }, 42),
    ).toEqual({
      ok: true,
      state: {
        a: {
          kind: 'array',
          items: [
            { id: 0, value: 5 },
            { id: 1, value: 2 },
            { id: 42, value: 7 },
          ],
        },
        b: state().b,
      },
    });
  });

  test('applyOperation set does not ask for an id when the index is out of bounds', () => {
    let asked = 0;
    applyOperation(
      state(),
      { op: 'set', target: 'a', i: 9, value: 1, prev: 1 },
      () => asked++,
    );
    expect(asked).toBe(0);
  });

  test('applyOperation set does not ask for an id when prev is wrong', () => {
    let asked = 0;
    applyOperation(
      state(),
      { op: 'set', target: 'a', i: 0, value: 1, prev: 4 },
      () => asked++,
    );
    expect(asked).toBe(0);
  });

  test('applyOperation set asks for one id when valid', () => {
    let asked = 0;
    applyOperation(
      state(),
      { op: 'set', target: 'a', i: 0, value: 1, prev: 5 },
      () => asked++,
    );
    expect(asked).toBe(1);
  });

  test('applyOperation set rejects a wrong prev', () => {
    expect(apply({ op: 'set', target: 'a', i: 0, value: 1, prev: 4 })).toEqual({
      ok: false,
      problem: 'set prev 4 but slot held 5',
    });
  });

  test('applyOperation does not mutate the state it is given', () => {
    const before = state();
    applyOperation(before, { op: 'swap', target: 'a', i: 0, j: 2 }, () => 9);
    applyOperation(
      before,
      { op: 'set', target: 'a', i: 0, value: 0, prev: 5 },
      () => 9,
    );
    expect(before).toEqual(state());
  });

  test('applyOperation compare returns 0 when the slots are equal', () => {
    expect(
      apply({ op: 'compare', target: 'a', i: 0, j: 2, result: 0 }),
    ).toEqual({ ok: true, state: state() });
  });

  test('applyOperation compare returns 1 when slot i is larger', () => {
    expect(
      apply({ op: 'compare', target: 'a', i: 0, j: 1, result: 1 }),
    ).toEqual({ ok: true, state: state() });
  });

  test('applyOperation compare returns -1 when slot i is smaller', () => {
    expect(
      apply({ op: 'compare', target: 'a', i: 1, j: 0, result: -1 }),
    ).toEqual({ ok: true, state: state() });
  });

  test('applyOperation compare rejects a wrong result', () => {
    expect(
      apply({ op: 'compare', target: 'a', i: 0, j: 1, result: -1 }),
    ).toEqual({ ok: false, problem: 'compare result -1 is wrong' });
  });

  test('applyOperation compareValue accepts the result matching the held value', () => {
    expect(
      apply({ op: 'compareValue', target: 'a', i: 1, value: 3, result: -1 }),
    ).toEqual({ ok: true, state: state() });
  });

  test('applyOperation compareValue rejects a wrong result', () => {
    expect(
      apply({ op: 'compareValue', target: 'a', i: 1, value: 3, result: 1 }),
    ).toEqual({ ok: false, problem: 'compareValue result 1 is wrong' });
  });

  const outOfBounds = (op: Operation, index: number) => {
    expect(apply(op)).toEqual({
      ok: false,
      problem: `Index ${index} is out of bounds for 'a' (length 3)`,
    });
  };

  test('applyOperation compare rejects i past the end', () => {
    outOfBounds({ op: 'compare', target: 'a', i: 3, j: 0, result: 1 }, 3);
  });

  test('applyOperation compare rejects j past the end', () => {
    outOfBounds({ op: 'compare', target: 'a', i: 0, j: 3, result: -1 }, 3);
  });

  test('applyOperation compare rejects a negative j', () => {
    outOfBounds({ op: 'compare', target: 'a', i: 0, j: -1, result: 1 }, -1);
  });

  test('applyOperation compareValue rejects a fractional i', () => {
    outOfBounds(
      { op: 'compareValue', target: 'a', i: 0.5, value: 1, result: 1 },
      0.5,
    );
  });

  test('applyOperation swap rejects i past the end', () => {
    outOfBounds({ op: 'swap', target: 'a', i: 3, j: 0 }, 3);
  });

  test('applyOperation swap rejects j past the end', () => {
    outOfBounds({ op: 'swap', target: 'a', i: 0, j: 3 }, 3);
  });

  test('applyOperation set rejects a negative i', () => {
    outOfBounds({ op: 'set', target: 'a', i: -1, value: 1, prev: 1 }, -1);
  });

  test('applyOperation rejects an unknown target', () => {
    expect(apply({ op: 'swap', target: 'zz', i: 0, j: 0 })).toEqual({
      ok: false,
      problem: "Unknown array structure 'zz'",
    });
  });

  test('applyOperation rejects a target that is not an array', () => {
    const tree: State = { t: { kind: 'tree', root: null, nodes: [] } };
    expect(
      applyOperation(tree, { op: 'swap', target: 't', i: 0, j: 0 }, () => 0),
    ).toEqual({ ok: false, problem: "Unknown array structure 't'" });
  });

  test('applyOperation init leaves the state', () => {
    const before = state();
    expect(applyOperation(before, { op: 'init' }, () => 0)).toEqual({
      ok: true,
      state: before,
    });
  });

  test('applyOperation mark leaves the state', () => {
    const before = state();
    expect(applyOperation(before, { op: 'mark' }, () => 0)).toEqual({
      ok: true,
      state: before,
    });
  });

  test('applyOperation done leaves the state', () => {
    const before = state();
    expect(applyOperation(before, { op: 'done' }, () => 0)).toEqual({
      ok: true,
      state: before,
    });
  });
});

describe('bounds rules', () => {
  test('slotProblem accepts the first index', () => {
    expect(slotProblem(3, 0, 'a')).toBeUndefined();
  });

  test('slotProblem accepts the last index', () => {
    expect(slotProblem(3, 2, 'a')).toBeUndefined();
  });

  test('slotProblem rejects an index past the end with a message', () => {
    expect(slotProblem(3, 3, 'a')).toBe(
      "Index 3 is out of bounds for 'a' (length 3)",
    );
  });

  test('slotProblem rejects negative indices', () => {
    expect(slotProblem(3, -1, 'a')).toBe(
      "Index -1 is out of bounds for 'a' (length 3)",
    );
  });

  test('slotProblem rejects fractional indices', () => {
    expect(slotProblem(3, 1.5, 'a')).toBe(
      "Index 1.5 is out of bounds for 'a' (length 3)",
    );
  });
});

describe('statKey and sign', () => {
  test('statKey counts compare as compares', () => {
    expect(statKey({ op: 'compare', target: 'a', i: 0, j: 1, result: 0 })).toBe(
      'compares',
    );
  });

  test('statKey counts compareValue as compares', () => {
    expect(
      statKey({ op: 'compareValue', target: 'a', i: 0, value: 1, result: 0 }),
    ).toBe('compares');
  });

  test('statKey counts swap as swaps', () => {
    expect(statKey({ op: 'swap', target: 'a', i: 0, j: 1 })).toBe('swaps');
  });

  test('statKey counts set as sets', () => {
    expect(statKey({ op: 'set', target: 'a', i: 0, value: 1, prev: 1 })).toBe(
      'sets',
    );
  });

  test('statKey counts init as nothing', () => {
    expect(statKey({ op: 'init' })).toBeUndefined();
  });

  test('statKey counts mark as nothing', () => {
    expect(statKey({ op: 'mark' })).toBeUndefined();
  });

  test('statKey counts done as nothing', () => {
    expect(statKey({ op: 'done' })).toBeUndefined();
  });

  test('sign maps a negative number to -1', () => {
    expect(sign(-7)).toBe(-1);
  });

  test('sign maps zero to 0', () => {
    expect(sign(0)).toBe(0);
  });

  test('sign maps a positive number to 1', () => {
    expect(sign(3)).toBe(1);
  });
});

describe('pinned trace', () => {
  const def: AlgorithmDef<{ values: number[] }, unknown> = {
    id: 'pin',
    name: 'Pin',
    pseudocode: [],
    input: [{ name: 'values', kind: 'numberArray' }],
    run: (t) => {
      const a = t.array('a');
      a.compare(0, 1);
      a.swap(0, 1);
      a.set(2, 9);
      a.swap(1, 2);
    },
  };

  const recordedTrace = trace(def, { values: [4, 4, 1] });

  test('the Tracer reproduces a hand-written sequence of Operations', () => {
    expect(recordedTrace.steps.map((s) => s.operation)).toEqual([
      { op: 'init' },
      { op: 'compare', target: 'a', i: 0, j: 1, result: 0 },
      { op: 'swap', target: 'a', i: 0, j: 1 },
      { op: 'set', target: 'a', i: 2, value: 9, prev: 1 },
      { op: 'swap', target: 'a', i: 1, j: 2 },
      { op: 'done' },
    ]);
  });

  test('the Tracer reproduces a hand-written sequence of States', () => {
    const items = (...pairs: [number, number][]) => ({
      a: {
        kind: 'array',
        items: pairs.map(([id, value]) => ({ id, value })),
      },
    });
    expect(recordedTrace.steps.map((s) => s.state)).toEqual([
      items([0, 4], [1, 4], [2, 1]),
      items([0, 4], [1, 4], [2, 1]),
      items([1, 4], [0, 4], [2, 1]),
      items([1, 4], [0, 4], [3, 9]),
      items([1, 4], [3, 9], [0, 4]),
      items([1, 4], [3, 9], [0, 4]),
    ]);
  });

  test('the Tracer reproduces a hand-written Stats count', () => {
    expect(recordedTrace.stats).toEqual({ compares: 1, swaps: 2, sets: 1 });
  });
});

describe('slotsTouched', () => {
  test('slotsTouched marks both slots of a compare on the named structure', () => {
    expect(
      slotsTouched({ op: 'compare', target: 'a', i: 0, j: 2, result: 0 }, 'a'),
    ).toEqual([
      { index: 0, kind: 'compare' },
      { index: 2, kind: 'compare' },
    ]);
  });

  test('slotsTouched marks the one slot of a compareValue', () => {
    expect(
      slotsTouched(
        { op: 'compareValue', target: 'a', i: 1, value: 4, result: 1 },
        'a',
      ),
    ).toEqual([{ index: 1, kind: 'compare' }]);
  });

  test('slotsTouched marks both slots of a swap', () => {
    expect(slotsTouched({ op: 'swap', target: 'a', i: 0, j: 1 }, 'a')).toEqual([
      { index: 0, kind: 'swap' },
      { index: 1, kind: 'swap' },
    ]);
  });

  test('slotsTouched marks the one slot of a set', () => {
    expect(
      slotsTouched({ op: 'set', target: 'a', i: 2, value: 7, prev: 5 }, 'a'),
    ).toEqual([{ index: 2, kind: 'set' }]);
  });

  test('slotsTouched touches nothing in a structure other than the target', () => {
    expect(slotsTouched({ op: 'swap', target: 'a', i: 0, j: 1 }, 'b')).toEqual(
      [],
    );
  });

  test('slotsTouched touches nothing for init', () => {
    expect(slotsTouched({ op: 'init' }, 'a')).toEqual([]);
  });

  test('slotsTouched touches nothing for mark', () => {
    expect(slotsTouched({ op: 'mark' }, 'a')).toEqual([]);
  });

  test('slotsTouched touches nothing for done', () => {
    expect(slotsTouched({ op: 'done' }, 'a')).toEqual([]);
  });
});

describe('statsAfterStep', () => {
  const def: AlgorithmDef<{ values: number[] }, unknown> = {
    id: 'stats',
    name: 'Stats',
    pseudocode: [],
    input: [{ name: 'values', kind: 'numberArray' }],
    run: (t) => {
      const a = t.array('a');
      a.compare(0, 1);
      a.swap(0, 1);
      a.set(2, 9);
      a.swap(1, 2);
    },
  };
  const source = trace(def, { values: [4, 4, 1] });

  test('statsAfterStep at step 0 lists every stat with a zero count', () => {
    expect(statsAfterStep(source, 0)).toEqual({
      compares: 0,
      swaps: 0,
      sets: 0,
    });
  });

  test('statsAfterStep in the middle counts only the steps so far', () => {
    expect(statsAfterStep(source, 3)).toEqual({
      compares: 1,
      swaps: 1,
      sets: 1,
    });
  });

  test('statsAfterStep at the last step equals the trace stats', () => {
    expect(statsAfterStep(source, source.steps.length - 1)).toEqual(
      source.stats,
    );
  });

  test('statsAfterStep keeps the stat names in trace order', () => {
    expect(Object.keys(statsAfterStep(source, 2))).toEqual(
      Object.keys(source.stats),
    );
  });

  test('statsAfterStep rejects a step outside the trace', () => {
    expect(() => statsAfterStep(source, 99)).toThrow('Step 99 is out of range');
  });
});
