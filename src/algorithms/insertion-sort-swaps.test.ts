import { expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { trace } from '../trace/index.js';
import { insertionSortSwapsDef } from './insertion-sort-swaps.js';

function inversions(values: number[]): number {
  let count = 0;
  for (const [i, left] of values.entries()) {
    for (const right of values.slice(i + 1)) {
      if (left > right) count++;
    }
  }
  return count;
}

algorithmContract(insertionSortSwapsDef, {
  check({ values }, result) {
    expect(result).toEqual(values.toSorted((x, y) => x - y));
  },
  guarantee(step, { input }) {
    const items = step.state.a;
    if (items?.kind !== 'array') throw new Error('expected array a');
    if (input.values.length === 0) return;
    const sorted = step.marks.ranges.sorted;
    if (sorted === undefined) return;
    const key = step.marks.pointers.key?.at;
    const upTo = key === undefined ? sorted.to : sorted.to + 1;
    const rest = items.items
      .slice(0, upTo)
      .filter((_, index) => index !== key)
      .map((item) => item.value);
    expect(rest).toEqual(rest.toSorted((x, y) => x - y));
  },
  bounds(recordedTrace, { values }) {
    const inverted = inversions(values);
    expect(recordedTrace.stats.swaps).toBe(inverted);
    expect(recordedTrace.stats.compares).toBeGreaterThanOrEqual(inverted);
    expect(recordedTrace.stats.compares).toBeLessThanOrEqual(
      inverted + Math.max(values.length - 1, 0),
    );
    const finalState =
      recordedTrace.steps[recordedTrace.steps.length - 1]?.state.a;
    if (finalState?.kind !== 'array') throw new Error('expected array a');
    const equalPairsInOrder = finalState.items.every((item, index) => {
      const next = finalState.items[index + 1];
      return (
        next === undefined || item.value !== next.value || item.id < next.id
      );
    });
    expect(equalPairsInOrder).toBe(true);
  },
  pinned: [
    {
      input: { values: [] },
      stats: { compares: 0, swaps: 0, sets: 0 },
      result: [],
    },
    {
      input: { values: [1, 2, 3] },
      stats: { compares: 2, swaps: 0, sets: 0 },
      result: [1, 2, 3],
    },
    {
      input: { values: [3, 2, 1] },
      stats: { compares: 3, swaps: 3, sets: 0 },
      result: [1, 2, 3],
    },
  ],
});

test('insertion-sort-swaps finishes the 64-item worst case under the 10,000 step cap', () => {
  const values = Array.from({ length: 64 }, (_, index) => 63 - index);
  const recordedTrace = trace(insertionSortSwapsDef, { values });
  expect(recordedTrace.steps.length).toBeLessThan(10_000);
  expect(recordedTrace.stats.swaps).toBe(2016);
});

test('insertion-sort-swaps points each step of [2, 1] at the pseudocode line it carries out', () => {
  const recordedTrace = trace(insertionSortSwapsDef, { values: [2, 1] });
  expect(recordedTrace.steps.map((step) => step.line)).toEqual([
    undefined,
    0,
    1,
    2,
    0,
    1,
    2,
    3,
    4,
    2,
    0,
    0,
  ]);
});

test('insertion-sort-swaps carries the key pointer with its item and ends with the whole array sorted', () => {
  const recordedTrace = trace(insertionSortSwapsDef, { values: [2, 1] });
  const keys = recordedTrace.steps.map((step) => step.marks.pointers.key?.at);
  expect(keys).toEqual([
    undefined,
    undefined,
    0,
    0,
    undefined,
    1,
    1,
    0,
    0,
    0,
    0,
    0,
  ]);
  const finalStep = recordedTrace.steps[recordedTrace.steps.length - 1];
  expect(finalStep?.marks.ranges).toEqual({
    sorted: { target: 'a', from: 0, to: 2 },
    unsorted: { target: 'a', from: 2, to: 2 },
  });
});
