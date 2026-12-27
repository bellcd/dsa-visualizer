import { expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { trace } from '../trace/index.js';
import { pairSumTwoPointersDef } from './pair-sum-two-pointers.js';

function hasPair(values: number[], target: number, from: number, to: number) {
  return values.some((value, p) =>
    values.some(
      (other, q) => p < q && (p < from || q > to) && value + other === target,
    ),
  );
}

algorithmContract(pairSumTwoPointersDef, {
  check(params, result) {
    if (result === null) {
      expect(
        hasPair(
          params.values,
          params.target,
          params.values.length,
          params.values.length,
        ),
      ).toBe(false);
      return;
    }
    const [lo, hi] = result;
    expect(lo).toBeLessThan(hi);
    const picked = params.values.filter(
      (_, index) => index === lo || index === hi,
    );
    expect(picked.reduce((sum, value) => sum + value, 0)).toBe(params.target);
    expect(picked).toHaveLength(2);
  },
  guarantee(step, context) {
    const items = step.state.a;
    if (items?.kind !== 'array') throw new Error('expected array a');
    expect(items.items.map((item) => item.value)).toEqual(context.input.values);
    const lo = step.marks.pointers.lo?.at;
    const hi = step.marks.pointers.hi?.at;
    if (typeof lo !== 'number' || typeof hi !== 'number') return;
    expect(hasPair(context.input.values, context.input.target, lo, hi)).toBe(
      false,
    );
  },
  bounds(recordedTrace, params) {
    const limit = Math.max(params.values.length - 1, 0);
    expect(recordedTrace.stats.compares ?? 0).toBeLessThanOrEqual(limit);
  },
  pinned: [
    {
      input: { values: [], target: 0 },
      stats: { compares: 0, swaps: 0, sets: 0 },
      result: null,
    },
    {
      input: { values: [1, 2, 4, 7, 11], target: 9 },
      stats: { compares: 3, swaps: 0, sets: 0 },
      result: [1, 3],
    },
  ],
});

test('pair-sum-two-pointers finishes the 64-item worst case well under the step cap', () => {
  const values = Array.from({ length: 64 }, (_, index) => index);
  const recordedTrace = trace(pairSumTwoPointersDef, { values, target: 198 });
  expect(recordedTrace.result).toBeNull();
  expect(recordedTrace.steps.length).toBeLessThan(10_000);
});

test('pair-sum-two-pointers rejects unsorted values naming the field', () => {
  expect(() =>
    trace(pairSumTwoPointersDef, { values: [3, 1], target: 4 }),
  ).toThrow(
    'values must be in ascending order, but values[0] is 3 and values[1] is 1',
  );
});

test('pair-sum-two-pointers rejects a target outside -198 to 198', () => {
  expect(() =>
    trace(pairSumTwoPointersDef, { values: [1], target: 199 }),
  ).toThrow('target');
});

test('pair-sum-two-pointers walks a found pair step by step, ending on the equal check', () => {
  const recordedTrace = trace(pairSumTwoPointersDef, {
    values: [1, 2, 4, 7, 11],
    target: 9,
  });
  const actual = recordedTrace.steps.map((step) => ({
    op: step.operation.op,
    line: step.line,
    lo: step.marks.pointers.lo?.at,
    hi: step.marks.pointers.hi?.at,
    sum: step.marks.vars.sum,
    note: step.note,
  }));
  const expected = [
    { op: 'init' },
    { op: 'mark', line: 0, lo: 0, hi: 4 },
    { op: 'mark', line: 1, lo: 0, hi: 4 },
    { op: 'mark', line: 2, lo: 0, hi: 4, sum: 12 },
    {
      op: 'compareValue',
      line: 3,
      lo: 0,
      hi: 4,
      sum: 12,
      note: 'a[lo] + a[hi] = 12 vs target',
    },
    { op: 'mark', line: 5, lo: 0, hi: 4, sum: 12 },
    { op: 'mark', line: 7, lo: 0, hi: 4, sum: 12 },
    { op: 'mark', line: 8, lo: 0, hi: 3, sum: 12 },
    { op: 'mark', line: 1, lo: 0, hi: 3, sum: 12 },
    { op: 'mark', line: 2, lo: 0, hi: 3, sum: 8 },
    {
      op: 'compareValue',
      line: 3,
      lo: 0,
      hi: 3,
      sum: 8,
      note: 'a[lo] + a[hi] = 8 vs target',
    },
    { op: 'mark', line: 5, lo: 0, hi: 3, sum: 8 },
    { op: 'mark', line: 6, lo: 1, hi: 3, sum: 8 },
    { op: 'mark', line: 1, lo: 1, hi: 3, sum: 8 },
    { op: 'mark', line: 2, lo: 1, hi: 3, sum: 9 },
    {
      op: 'compareValue',
      line: 3,
      lo: 1,
      hi: 3,
      sum: 9,
      note: 'a[lo] + a[hi] = 9 vs target',
    },
    { op: 'done', line: 4, lo: 1, hi: 3, sum: 9 },
  ];
  expect(actual).toEqual(expected);
  expect(recordedTrace.result).toEqual([1, 3]);
});

test('pair-sum-two-pointers ends on return null with the pointers having met', () => {
  const recordedTrace = trace(pairSumTwoPointersDef, {
    values: [1, 2],
    target: 100,
  });
  const last = recordedTrace.steps[recordedTrace.steps.length - 1];
  expect(last?.line).toBe(9);
  expect(last?.marks.pointers).toEqual({
    lo: { target: 'a', at: 1 },
    hi: { target: 'a', at: 1 },
  });
});

test('pair-sum-two-pointers puts lo at 0 and hi at -1 on an empty array', () => {
  const recordedTrace = trace(pairSumTwoPointersDef, { values: [], target: 0 });
  const last = recordedTrace.steps[recordedTrace.steps.length - 1];
  expect(last?.marks.pointers).toEqual({
    lo: { target: 'a', at: 0 },
    hi: { target: 'a', at: -1 },
  });
  expect(recordedTrace.steps.map((step) => step.line)).toEqual([
    undefined,
    0,
    1,
    9,
  ]);
});

test('pair-sum-two-pointers returns the first pair it finds when several add up to the target', () => {
  const recordedTrace = trace(pairSumTwoPointersDef, {
    values: [1, 2, 3, 4, 5, 6],
    target: 7,
  });
  expect(recordedTrace.result).toEqual([0, 5]);
});

test('pair-sum-two-pointers pairs two equal values at different indices', () => {
  const recordedTrace = trace(pairSumTwoPointersDef, {
    values: [3, 3],
    target: 6,
  });
  expect(recordedTrace.result).toEqual([0, 1]);
});

test('pair-sum-two-pointers never uses a single element twice', () => {
  const recordedTrace = trace(pairSumTwoPointersDef, {
    values: [4],
    target: 8,
  });
  expect(recordedTrace.result).toBeNull();
});
