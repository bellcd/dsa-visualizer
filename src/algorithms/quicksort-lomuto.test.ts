import { expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { trace } from '../trace/index.js';
import { quicksortLomutoDef } from './quicksort-lomuto.js';

function sortedBy(values: number[]): number[] {
  return values.toSorted((x, y) => x - y);
}

function itemValues(step: { state: Record<string, unknown> }): number[] {
  const structure = step.state.a;
  if (
    typeof structure !== 'object' ||
    structure === null ||
    !('items' in structure) ||
    !Array.isArray(structure.items)
  )
    throw new Error('expected array a');
  return structure.items.map((item: { value: number }) => item.value);
}

algorithmContract(quicksortLomutoDef, {
  check({ values }, result) {
    expect(result).toEqual(sortedBy(values));
  },
  guarantee(step, { input }) {
    const values = itemValues(step);
    const expected = sortedBy(input.values);
    const pivotValue = step.marks.vars.pivotValue;
    const le = step.marks.ranges.le;
    if (typeof pivotValue === 'number' && le !== undefined) {
      expect(
        values.slice(le.from, le.to).filter((v) => v > pivotValue),
      ).toEqual([]);
    }
    const i = step.marks.pointers.i;
    const j = step.marks.pointers.j;
    if (typeof pivotValue === 'number' && i !== undefined && j !== undefined) {
      expect(
        values.slice(Number(i.at), Number(j.at)).filter((v) => v <= pivotValue),
      ).toEqual([]);
    }
    for (const entry of step.marks.tags.placed ?? []) {
      expect(values[Number(entry.at)]).toBe(expected[Number(entry.at)]);
    }
    expect(step.depth ?? 0).toBeLessThanOrEqual(
      Math.max(input.values.length, 1),
    );
  },
  bounds(recordedTrace, { values }) {
    const n = values.length;
    expect(recordedTrace.stats.compares).toBeLessThanOrEqual((n * (n - 1)) / 2);
  },
  examples: [
    { values: [3, 1, 2], pivotChoice: 'random' },
    { values: [2, 2, 1, 1], pivotChoice: 'random' },
  ],
  pinned: [
    {
      input: { values: [], pivotChoice: 'last' },
      stats: { compares: 0, swaps: 0, sets: 0 },
      result: [],
    },
    {
      input: { values: [3, 1, 2], pivotChoice: 'last' },
      stats: { compares: 2, swaps: 2, sets: 0 },
      result: [1, 2, 3],
    },
    {
      input: { values: [1, 2, 3, 4], pivotChoice: 'last' },
      stats: { compares: 6, swaps: 9, sets: 0 },
      result: [1, 2, 3, 4],
    },
  ],
});

test('quicksort-lomuto finishes the 64-item worst case under the step cap', () => {
  const values = Array.from({ length: 64 }, (_, index) => index - 32);
  const recordedTrace = trace(quicksortLomutoDef, {
    values,
    pivotChoice: 'last',
  });
  expect(recordedTrace.steps.length).toBeLessThan(10_000);
  expect(recordedTrace.result).toEqual(values);
});

test('quicksort-lomuto gives the same trace for the same seed and pivot choice random', () => {
  const input = { values: [9, 4, 7, 1, 8, 2, 6], pivotChoice: 'random' };
  expect(trace(quicksortLomutoDef, input, 5)).toEqual(
    trace(quicksortLomutoDef, input, 5),
  );
});

test('quicksort-lomuto random pivot choice picks different pivots for different seeds', () => {
  const input = { values: [9, 4, 7, 1, 8, 2, 6, 3, 5], pivotChoice: 'random' };
  const operationsOf = (seed: number) =>
    trace(quicksortLomutoDef, input, seed).steps.map((step) => step.operation);
  expect(operationsOf(1)).not.toEqual(operationsOf(2));
});

test('quicksort-lomuto walks [2, 1, 3] one pseudocode line per step and finishes on the done step with the last base-case line', () => {
  const recordedTrace = trace(quicksortLomutoDef, {
    values: [2, 1, 3],
    pivotChoice: 'last',
  });
  expect(recordedTrace.steps.map((step) => step.line)).toEqual([
    undefined,
    0,
    1,
    3,
    4,
    5,
    6,
    4,
    5,
    6,
    4,
    7,
    8,
    0,
    1,
    3,
    4,
    5,
    4,
    7,
    8,
    0,
    1,
    9,
    0,
    1,
    9,
    0,
    1,
    1,
  ]);
});

test('quicksort-lomuto marks the partition range, pointers and pivot value while scanning', () => {
  const recordedTrace = trace(quicksortLomutoDef, {
    values: [2, 1, 3],
    pivotChoice: 'last',
  });
  const scanStep = recordedTrace.steps[6];
  expect(scanStep?.marks).toEqual({
    pointers: {
      i: { target: 'a', at: 1 },
      j: { target: 'a', at: 0 },
      pivot: { target: 'a', at: 2 },
    },
    ranges: {
      part: { target: 'a', from: 0, to: 3 },
      le: { target: 'a', from: 0, to: 1 },
    },
    tags: {},
    vars: { pivotValue: 3 },
  });
});

test('quicksort-lomuto tags the item placed after each partition and the lone item of a one-item range', () => {
  const recordedTrace = trace(quicksortLomutoDef, {
    values: [2, 1],
    pivotChoice: 'last',
  });
  const last = recordedTrace.steps[recordedTrace.steps.length - 1];
  expect(last?.marks.tags).toEqual({
    placed: [
      { target: 'a', at: 0, tag: 'placed' },
      { target: 'a', at: 1, tag: 'placed' },
    ],
  });
});

test('quicksort-lomuto records recursion depth one deeper for each nested call', () => {
  const recordedTrace = trace(quicksortLomutoDef, {
    values: [2, 1],
    pivotChoice: 'last',
  });
  expect(recordedTrace.steps.map((step) => step.depth)).toEqual([
    undefined,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    2,
    2,
    1,
    2,
    2,
    undefined,
  ]);
});
