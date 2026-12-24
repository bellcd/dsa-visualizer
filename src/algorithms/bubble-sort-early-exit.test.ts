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
    line: 10,
    marks: {
      ranges: { sorted: { target: 'a', from: 0, to: 3 } },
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
      ranges: { sorted: { target: 'a', from: 1, to: 2 } },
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
    8,
    11,
    1,
  ]);
});

test('bubble-sort-early-exit sets the pointer on the failed inner check to the last index it reached', () => {
  const recordedTrace = trace(bubbleSortEarlyExitDef, { values: [1, 2] });
  const checks = recordedTrace.steps.filter((step) => step.line === 3);
  const failed = checks[checks.length - 1];
  expect(failed?.marks.pointers.i).toEqual({ target: 'a', at: 1 });
});
