import { describe, expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { formFields, InputError, trace } from '../trace/index.js';
import { binarySearchLeftmostDef } from './binary-search-leftmost.js';

algorithmContract(binarySearchLeftmostDef, {
  check({ values, target }, result) {
    expect(result).toBe(values.indexOf(target));
  },
  guarantee(step, { input }) {
    const a = step.state.a;
    if (a?.kind !== 'array') throw new Error('expected array a');
    expect(a.items.map((item) => item.value)).toEqual(input.values);
    const candidates = step.marks.ranges.candidates;
    if (candidates === undefined) return;
    const before = input.values.slice(0, candidates.from);
    const after = input.values.slice(candidates.to);
    expect(before.every((value) => value < input.target)).toBe(true);
    expect(after.every((value) => value >= input.target)).toBe(true);
  },
  bounds(recordedTrace, { values }) {
    const bound =
      values.length === 0 ? 0 : Math.ceil(Math.log2(values.length + 1)) + 1;
    expect(recordedTrace.stats.compares).toBeLessThanOrEqual(bound);
    if (values.length === 0) expect(recordedTrace.stats.compares).toBe(0);
  },
  examples: [
    { values: [], target: 0 },
    { values: [5], target: 5 },
    { values: [5], target: 4 },
    { values: [1, 2, 3], target: -50 },
    { values: [1, 2, 3], target: 50 },
    { values: [7, 7, 7, 7, 7], target: 7 },
    { values: [1, 2, 2, 2, 2, 3, 3], target: 2 },
  ],
  pinned: [
    {
      input: { values: [], target: 1 },
      stats: { compares: 0, swaps: 0, sets: 0 },
      result: -1,
    },
    {
      input: { values: [1, 3, 3, 3, 7], target: 3 },
      stats: { compares: 4, swaps: 0, sets: 0 },
      result: 1,
    },
    {
      input: { values: [7, 7, 7, 7, 7], target: 7 },
      stats: { compares: 4, swaps: 0, sets: 0 },
      result: 0,
    },
    {
      input: { values: [1, 3, 5], target: 9 },
      stats: { compares: 2, swaps: 0, sets: 0 },
      result: -1,
    },
  ],
});

describe('binary-search-leftmost trace', () => {
  const found = trace(binarySearchLeftmostDef, {
    values: [1, 3, 3, 3, 7],
    target: 3,
  });
  const absent = trace(binarySearchLeftmostDef, {
    values: [1, 3, 5],
    target: 9,
  });
  const empty = trace(binarySearchLeftmostDef, { values: [], target: 1 });

  test('binary-search-leftmost gives every pseudocode line its own step, including the loop check that fails', () => {
    const expected = [
      undefined,
      0,
      1,
      2,
      3,
      5,
      1,
      2,
      3,
      5,
      1,
      2,
      3,
      4,
      1,
      6,
      7,
    ];
    expect(found.steps.map((step) => step.line)).toEqual(expected);
  });

  test('binary-search-leftmost shows candidates, mid and the target on each compare of a found run', () => {
    const expected = [
      {
        pointers: { mid: { target: 'a', at: 2 } },
        ranges: { candidates: { target: 'a', from: 0, to: 5 } },
      },
      {
        pointers: { mid: { target: 'a', at: 1 } },
        ranges: { candidates: { target: 'a', from: 0, to: 2 } },
      },
      {
        pointers: { mid: { target: 'a', at: 0 } },
        ranges: { candidates: { target: 'a', from: 0, to: 1 } },
      },
    ];
    const actual = [4, 8, 12].map((index) => ({
      pointers: found.steps[index]?.marks.pointers,
      ranges: found.steps[index]?.marks.ranges,
    }));
    expect(actual).toEqual(expected);
    expect(found.steps[4]?.marks.vars).toEqual({ target: 3 });
  });

  test('binary-search-leftmost moves lo or hi on its own step after the compare', () => {
    expect(found.steps[5]?.marks.ranges.candidates).toEqual({
      target: 'a',
      from: 0,
      to: 2,
    });
    expect(found.steps[13]?.marks.ranges.candidates).toEqual({
      target: 'a',
      from: 1,
      to: 1,
    });
  });

  test('binary-search-leftmost compares a[lo] against the target after the loop check fails', () => {
    const step = found.steps[15];
    expect(step?.line).toBe(6);
    expect(step?.operation).toMatchObject({ op: 'compareValue', i: 1 });
  });

  test('binary-search-leftmost keeps mid and candidates on the last step', () => {
    const last = found.steps[found.steps.length - 1];
    const expected = {
      line: 7,
      pointers: { mid: { target: 'a', at: 0 } },
      ranges: { candidates: { target: 'a', from: 1, to: 1 } },
    };
    const actual = {
      line: last?.line,
      pointers: last?.marks.pointers,
      ranges: last?.marks.ranges,
    };
    expect(actual).toEqual(expected);
  });

  test('binary-search-leftmost ends on the return -1 line when the target is above all items, with no final compare', () => {
    expect(absent.steps[absent.steps.length - 1]?.line).toBe(8);
    expect(absent.steps.map((step) => step.line)).toEqual([
      undefined,
      0,
      1,
      2,
      3,
      4,
      1,
      2,
      3,
      4,
      1,
      6,
      8,
    ]);
    expect(absent.stats.compares).toBe(2);
  });

  test('binary-search-leftmost steps through lines 0, 1, 6 and 8 only when the array is empty', () => {
    expect(empty.steps.map((step) => step.line)).toEqual([
      undefined,
      0,
      1,
      6,
      8,
    ]);
  });
});

describe('binary-search-leftmost menu entry', () => {
  test('binary-search-leftmost describes itself with nine pseudocode lines for the menu and panel', () => {
    expect(binarySearchLeftmostDef.name).toBe('Binary search, leftmost');
    expect(binarySearchLeftmostDef.pseudocode).toEqual([
      'lo = 0, hi = n',
      'while lo < hi',
      '  mid = floor((lo + hi) / 2)',
      '  if a[mid] < target',
      '    lo = mid + 1',
      '  else hi = mid',
      'if lo < n and a[lo] == target',
      '  return lo',
      'return -1',
    ]);
  });

  test('binary-search-leftmost asks for sorted values and a target in the form', () => {
    expect(formFields(binarySearchLeftmostDef.input)).toEqual([
      {
        name: 'values',
        kind: 'numberArray',
        minItems: 0,
        maxItems: 64,
        min: -99,
        max: 99,
        sorted: true,
      },
      { name: 'target', kind: 'number', min: -99, max: 99 },
    ]);
  });

  test('binary-search-leftmost rejects unsorted values', () => {
    expect(() =>
      trace(binarySearchLeftmostDef, { values: [2, 1], target: 1 }),
    ).toThrow(InputError);
  });
});
