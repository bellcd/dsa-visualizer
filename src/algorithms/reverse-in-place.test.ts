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
    const ids = items.items.map((item) => item.id);
    const left = step.marks.ranges['done-left'];
    const right = step.marks.ranges['done-right'];
    const leftFrom = left?.from ?? 0;
    const rightFrom = right?.from ?? 0;
    const leftIds = ids.slice(leftFrom, left?.to ?? 0);
    const rightIds = ids.slice(rightFrom, right?.to ?? 0);
    expect(leftIds).toEqual(
      leftIds.map((_, offset) => n - 1 - leftFrom - offset),
    );
    expect(rightIds).toEqual(
      rightIds.map((_, offset) => n - 1 - rightFrom - offset),
    );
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

test('reverse-in-place checks, swaps and moves the pointers on separate steps', () => {
  const recordedTrace = trace(reverseInPlaceDef, { values: [4, 5, 6, 7, 8] });
  expect(recordedTrace.steps.map((step) => step.operation.op)).toEqual([
    'init',
    'mark',
    'mark',
    'swap',
    'mark',
    'mark',
    'swap',
    'mark',
    'done',
  ]);
});

test('reverse-in-place keeps the pointers in view until the end, where they have met', () => {
  const recordedTrace = trace(reverseInPlaceDef, { values: [4, 5, 6, 7, 8] });
  const at = (i: number, j: number) => ({
    i: { target: 'a', at: i },
    j: { target: 'a', at: j },
  });
  expect(recordedTrace.steps.map((step) => step.marks.pointers)).toEqual([
    {},
    at(0, 4),
    at(0, 4),
    at(0, 4),
    at(1, 3),
    at(1, 3),
    at(1, 3),
    at(2, 2),
    at(2, 2),
  ]);
});

test('reverse-in-place grows the done ranges when the pointers move', () => {
  const recordedTrace = trace(reverseInPlaceDef, { values: [4, 5, 6, 7, 8] });
  const ranges = recordedTrace.steps.map((step) => step.marks.ranges);
  const done = (left: number, right: number) => ({
    'done-left': { target: 'a', from: 0, to: left },
    'done-right': { target: 'a', from: right, to: 5 },
  });
  expect(ranges).toEqual([
    {},
    done(0, 5),
    done(0, 5),
    done(0, 5),
    done(1, 4),
    done(1, 4),
    done(1, 4),
    done(2, 3),
    done(2, 3),
  ]);
});

test('reverse-in-place points each step at the pseudocode line it carries out', () => {
  const recordedTrace = trace(reverseInPlaceDef, { values: [1, 2, 3, 4] });
  expect(recordedTrace.steps.map((step) => step.line)).toEqual([
    undefined,
    0,
    1,
    2,
    3,
    1,
    2,
    3,
    1,
  ]);
});

test('reverse-in-place sets up and ends on the while check when there is nothing to swap', () => {
  const lines = (values: number[]) =>
    trace(reverseInPlaceDef, { values }).steps.map((step) => step.line);
  expect(lines([])).toEqual([undefined, 0, 1]);
  expect(lines([7])).toEqual([undefined, 0, 1]);
});

test('reverse-in-place shows n, i and j live, with i and j past the ends of an empty array', () => {
  const vars = (values: number[]) =>
    trace(reverseInPlaceDef, { values }).steps.map((step) => step.marks.vars);
  expect(vars([])).toEqual([{}, { n: 0, i: 0, j: -1 }, { n: 0, i: 0, j: -1 }]);
  expect(vars([4, 8, 6]).slice(1)).toEqual([
    { n: 3, i: 0, j: 2 },
    { n: 3, i: 0, j: 2 },
    { n: 3, i: 0, j: 2 },
    { n: 3, i: 1, j: 1 },
    { n: 3, i: 1, j: 1 },
  ]);
});
