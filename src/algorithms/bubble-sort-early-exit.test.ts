import { expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { trace } from '../trace/index.js';
import { bubbleSortEarlyExitDef } from './bubble-sort-early-exit.js';

function inversions(values: number[]): number {
  let count = 0;
  for (const [i, left] of values.entries()) {
    for (const right of values.slice(i + 1)) if (left > right) count++;
  }
  return count;
}

algorithmContract(bubbleSortEarlyExitDef, {
  check({ values }, result) {
    expect(result).toEqual(values.toSorted((x, y) => x - y));
  },
  guarantee(step) {
    const items = step.state.a;
    if (items?.kind !== 'array') throw new Error('expected array a');
    const sorted = step.marks.ranges.sorted;
    if (sorted === undefined) return;
    const values = items.items.map((item) => item.value);
    const inside = values.slice(sorted.from, sorted.to);
    expect(inside).toEqual(inside.toSorted((x, y) => x - y));
    const before = values.slice(0, sorted.from);
    if (before.length > 0 && inside.length > 0) {
      expect(Math.min(...inside)).toBeGreaterThanOrEqual(Math.max(...before));
    }
  },
  bounds(recordedTrace, { values }) {
    const n = values.length;
    expect(recordedTrace.stats.compares ?? 0).toBeLessThanOrEqual(
      (n * (n - 1)) / 2,
    );
    expect(recordedTrace.stats.swaps ?? 0).toBe(inversions(values));
  },
  pinned: [
    {
      input: { values: [5, 1, 4, 2, 8] },
      stats: { compares: 9, swaps: 4, sets: 0 },
      result: [1, 2, 4, 5, 8],
    },
    {
      input: { values: [1, 2, 3] },
      stats: { compares: 2, swaps: 0, sets: 0 },
      result: [1, 2, 3],
    },
  ],
});

test('bubble-sort-early-exit finishes the 64-item worst case under the step cap', () => {
  const values = Array.from({ length: 64 }, (_, index) => 99 - index);
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values });
  expect(recordedTrace.steps.length).toBeLessThan(10_000);
});

test('bubble-sort-early-exit stops after one pass on sorted input and marks everything sorted', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values: [1, 2, 3] });
  const last = recordedTrace.steps[recordedTrace.steps.length - 1];
  const expected = {
    line: 8,
    marks: {
      ranges: {
        sorted: { target: 'a', from: 0, to: 3 },
        unsorted: { target: 'a', from: 0, to: 0 },
      },
      vars: { swapped: false },
    },
  };
  expect(last).toMatchObject(expected);
});

test('bubble-sort-early-exit ends on the failed outer loop check when the last pass swapped', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values: [2, 1] });
  const last = recordedTrace.steps[recordedTrace.steps.length - 1];
  const expected = {
    line: 1,
    marks: {
      ranges: {
        sorted: { target: 'a', from: 0, to: 2 },
        unsorted: { target: 'a', from: 0, to: 0 },
      },
      vars: { swapped: true },
    },
  };
  expect(last).toMatchObject(expected);
});

test('bubble-sort-early-exit runs one line per step through a swap', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values: [2, 1] });
  expect(recordedTrace.steps.map((step) => step.line)).toEqual([
    undefined,
    0,
    1,
    2,
    3,
    4,
    5,
    6,
    3,
    7,
    9,
    1,
  ]);
});

test('bubble-sort-early-exit sets the pointer on the failed inner check to the last index it reached', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values: [1, 2] });
  const checks = recordedTrace.steps.filter((step) => step.line === 3);
  const failed = checks[checks.length - 1];
  expect(failed?.marks.pointers.i).toEqual({ target: 'a', at: 1 });
});

test('bubble-sort-early-exit moves sorted and unsorted together when end moves', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values: [3, 2, 1] });
  const moved = recordedTrace.steps.filter((step) => step.line === 9);
  expect(moved.map((step) => step.marks.ranges)).toEqual([
    {
      sorted: { target: 'a', from: 2, to: 3 },
      unsorted: { target: 'a', from: 0, to: 2 },
    },
    {
      sorted: { target: 'a', from: 0, to: 3 },
      unsorted: { target: 'a', from: 0, to: 0 },
    },
  ]);
});

test('bubble-sort-early-exit starts with an empty sorted part and everything unsorted', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values: [3, 2, 1] });
  expect(recordedTrace.steps[1]?.marks.ranges).toEqual({
    sorted: { target: 'a', from: 3, to: 3 },
    unsorted: { target: 'a', from: 0, to: 3 },
  });
});

test('bubble-sort-early-exit shows everything sorted and nothing unsorted on stop', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values: [1, 2, 3] });
  const stop = recordedTrace.steps.find((step) => step.line === 8);
  expect(stop?.marks.ranges).toEqual({
    sorted: { target: 'a', from: 0, to: 3 },
    unsorted: { target: 'a', from: 0, to: 0 },
  });
});

test('bubble-sort-early-exit keeps equal values in their original order', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, {
    values: [3, 1, 3, 2, 1],
  });
  const last = recordedTrace.steps[recordedTrace.steps.length - 1];
  const items = last?.state.a;
  if (items?.kind !== 'array') throw new Error('expected array a');
  const first = recordedTrace.steps[0]?.state.a;
  if (first?.kind !== 'array') throw new Error('expected array a');
  const idsByValue = (list: typeof items.items, value: number) =>
    list.filter((item) => item.value === value).map((item) => item.id);
  expect(idsByValue(items.items, 1)).toEqual(idsByValue(first.items, 1));
  expect(idsByValue(items.items, 3)).toEqual(idsByValue(first.items, 3));
});
