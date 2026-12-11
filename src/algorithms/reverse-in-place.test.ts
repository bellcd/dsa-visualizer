import { expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { trace } from '../trace/index.js';
import { reverseInPlaceDef } from './reverse-in-place.js';

algorithmContract(reverseInPlaceDef, {
  check({ values }, result) {
    expect(result).toEqual(values.toReversed());
  },
  guarantee(step, { input }) {
    const items = step.state.a;
    if (items?.kind !== 'array') throw new Error('expected array a');
    const n = input.values.length;
    const done = [
      step.marks.ranges['done-left'],
      step.marks.ranges['done-right'],
    ];
    for (const range of done) {
      if (range === undefined) continue;
      for (let position = range.from; position < range.to; position++) {
        expect(items.items[position]?.id).toBe(n - 1 - position);
      }
    }
  },
  bounds(recordedTrace, { values }) {
    expect(recordedTrace.stats.swaps).toBe(Math.floor(values.length / 2));
    expect(recordedTrace.stats.compares ?? 0).toBe(0);
    const finalState =
      recordedTrace.steps[recordedTrace.steps.length - 1]?.state.a;
    if (finalState?.kind !== 'array') throw new Error('expected array a');
    expect(finalState.items.map((item) => item.id)).toEqual(
      values.map((_, index) => values.length - 1 - index),
    );
  },
  examples: [
    { values: [] },
    { values: [7] },
    { values: [1, 2] },
    { values: [1, 2, 3] },
    { values: [1, 2, 3, 4] },
  ],
  pinned: [
    {
      input: { values: [] },
      stats: { compares: 0, swaps: 0, sets: 0 },
      result: [],
    },
    {
      input: { values: [4, 5, 6, 7, 8] },
      stats: { compares: 0, swaps: 2, sets: 0 },
      result: [8, 7, 6, 5, 4],
    },
  ],
});

test('reverse-in-place moves both pointers inward on each swap and clears them when they meet', () => {
  const recordedTrace = trace(reverseInPlaceDef, { values: [4, 5, 6, 7, 8] });
  const pointers = recordedTrace.steps.map((step) => step.marks.pointers);
  expect(pointers).toEqual([
    {},
    { i: { target: 'a', at: 0 }, j: { target: 'a', at: 4 } },
    { i: { target: 'a', at: 1 }, j: { target: 'a', at: 3 } },
    {},
  ]);
});

test('reverse-in-place grows the done ranges from both ends after each swap', () => {
  const recordedTrace = trace(reverseInPlaceDef, { values: [4, 5, 6, 7, 8] });
  const ranges = recordedTrace.steps.map((step) => step.marks.ranges);
  expect(ranges[ranges.length - 1]).toEqual({
    'done-left': { target: 'a', from: 0, to: 2 },
    'done-right': { target: 'a', from: 3, to: 5 },
  });
  expect(ranges[1]).toEqual({
    'done-left': { target: 'a', from: 0, to: 0 },
    'done-right': { target: 'a', from: 5, to: 5 },
  });
});

test('reverse-in-place points every swap step at the swap line', () => {
  const recordedTrace = trace(reverseInPlaceDef, { values: [1, 2, 3, 4] });
  expect(recordedTrace.steps.map((step) => step.line)).toEqual([
    undefined,
    2,
    2,
    1,
  ]);
});

test('reverse-in-place describes itself for the menu and the pseudocode panel', () => {
  expect(reverseInPlaceDef.name).toBe('Reverse in place');
  expect(reverseInPlaceDef.pseudocode).toEqual([
    'i = 0, j = n - 1',
    'while i < j',
    '  swap a[i], a[j]',
    '  i = i + 1, j = j - 1',
  ]);
});
