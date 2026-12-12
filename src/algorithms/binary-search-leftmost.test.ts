import { describe, expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { formFields, InputError, trace } from '../trace/index.js';
import { binarySearchLeftmostDef } from './binary-search-leftmost.js';

algorithmContract(binarySearchLeftmostDef, {
  check({ values, target }, result) {
    if (values.includes(target)) expect(values[result]).toBe(target);
    else expect(result).toBe(-1);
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
    const bound = Math.ceil(Math.log2(values.length + 1));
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
      stats: { compares: 1, swaps: 0, sets: 0 },
      result: 2,
    },
    {
      input: { values: [7, 7, 7, 7, 7], target: 7 },
      stats: { compares: 1, swaps: 0, sets: 0 },
      result: 2,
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
    values: [1, 3, 5, 7, 9],
    target: 7,
  });
  const absent = trace(binarySearchLeftmostDef, {
    values: [1, 3, 5],
    target: 9,
  });
  const below = trace(binarySearchLeftmostDef, {
    values: [1, 3, 5],
    target: 0,
  });
  const empty = trace(binarySearchLeftmostDef, { values: [], target: 1 });

  test('binary-search-leftmost gives every pseudocode line its own step, ending on the return when found', () => {
    const expected = [undefined, 0, 1, 2, 3, 5, 6, 1, 2, 3, 4];
    expect(found.steps.map((step) => step.line)).toEqual(expected);
  });

  test('binary-search-leftmost shows candidates, mid and the target on each compare of a found run', () => {
    const expected = [
      {
        pointers: { mid: { target: 'a', at: 2 } },
        ranges: { candidates: { target: 'a', from: 0, to: 5 } },
      },
      {
        pointers: { mid: { target: 'a', at: 3 } },
        ranges: { candidates: { target: 'a', from: 3, to: 5 } },
      },
    ];
    const actual = [4, 9].map((index) => ({
      pointers: found.steps[index]?.marks.pointers,
      ranges: found.steps[index]?.marks.ranges,
    }));
    expect(actual).toEqual(expected);
    expect(found.steps[4]?.marks.vars).toEqual({ target: 7 });
  });

  test('binary-search-leftmost moves lo on its own step after the compare', () => {
    const expected = [
      { target: 'a', from: 0, to: 5 },
      { target: 'a', from: 3, to: 5 },
    ];
    const actual = [5, 6].map(
      (index) => found.steps[index]?.marks.ranges.candidates,
    );
    expect(actual).toEqual(expected);
  });

  test('binary-search-leftmost moves hi on its own step after the compare', () => {
    const expected = [
      { target: 'a', from: 0, to: 3 },
      { target: 'a', from: 0, to: 1 },
    ];
    const actual = [5, 6].map(
      (index) => below.steps[index]?.marks.ranges.candidates,
    );
    expect(actual).toEqual(expected);
    expect(below.steps[6]?.line).toBe(7);
  });

  test('binary-search-leftmost keeps mid, candidates and the target on the last step', () => {
    const last = found.steps[found.steps.length - 1];
    const expected = {
      line: 4,
      pointers: { mid: { target: 'a', at: 3 } },
      ranges: { candidates: { target: 'a', from: 3, to: 5 } },
      vars: { target: 7 },
    };
    const actual = {
      line: last?.line,
      pointers: last?.marks.pointers,
      ranges: last?.marks.ranges,
      vars: last?.marks.vars,
    };
    expect(actual).toEqual(expected);
  });

  test('binary-search-leftmost ends on the return -1 line after the loop check fails when the target is above all items', () => {
    const expected = [undefined, 0, 1, 2, 3, 5, 6, 1, 2, 3, 5, 6, 1, 8];
    expect(absent.steps.map((step) => step.line)).toEqual(expected);
    expect(absent.stats.compares).toBe(2);
  });

  test('binary-search-leftmost steps through lines 0, 1 and 8 only when the array is empty', () => {
    expect(empty.steps.map((step) => step.line)).toEqual([undefined, 0, 1, 8]);
  });
});

describe('binary-search-leftmost menu entry', () => {
  test('binary-search-leftmost describes itself with nine pseudocode lines for the menu and panel', () => {
    expect(binarySearchLeftmostDef.name).toBe('Binary search, leftmost');
    expect(binarySearchLeftmostDef.pseudocode).toEqual([
      'lo = 0, hi = n - 1',
      'while lo <= hi',
      '  mid = lo + floor((hi - lo) / 2)',
      '  if a[mid] == target',
      '    return mid',
      '  else if a[mid] < target',
      '    lo = mid + 1',
      '  else hi = mid - 1',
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
