import { expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { trace } from '../trace/index.js';
import { linearSearchDef } from './linear-search.js';

algorithmContract(linearSearchDef, {
  check({ values, target }, result) {
    expect(result).toBe(values.indexOf(target));
  },
  guarantee(step, { input }) {
    const a = step.state.a;
    if (a?.kind !== 'array') throw new Error('expected array a');
    expect(a.items.map((item) => item.value)).toEqual(input.values);
    const checked = step.marks.ranges.checked;
    if (checked === undefined) return;
    const checkedValues = a.items
      .slice(checked.from, checked.to)
      .map((item) => item.value);
    expect(checkedValues).not.toContain(input.target);
  },
  bounds(recordedTrace, { values, target }) {
    const index = values.indexOf(target);
    const expected = index === -1 ? values.length : index + 1;
    expect(recordedTrace.stats.compares).toBe(expected);
    expect(recordedTrace.stats.swaps).toBe(0);
    expect(recordedTrace.stats.sets).toBe(0);
  },
  examples: [
    { values: [], target: 0 },
    { values: [5, 1, 2], target: 5 },
    { values: [1, 2, 5], target: 5 },
    { values: [1, 2, 3], target: 9 },
    { values: [7, 3, 7], target: 7 },
  ],
  pinned: [
    {
      input: { values: [4, -7, 12, 0, 9, 3], target: 9 },
      stats: { compares: 5, swaps: 0, sets: 0 },
      result: 4,
    },
    {
      input: { values: [1, 2, 3], target: 9 },
      stats: { compares: 3, swaps: 0, sets: 0 },
      result: -1,
    },
    {
      input: { values: [], target: 0 },
      stats: { compares: 0, swaps: 0, sets: 0 },
      result: -1,
    },
    {
      input: { values: [7, 3, 7], target: 7 },
      stats: { compares: 1, swaps: 0, sets: 0 },
      result: 0,
    },
  ],
});

test('linear search shows its pseudocode line, pointer, checked range and target on each step', () => {
  const recorded = trace(linearSearchDef, { values: [3, 5], target: 5 });
  const shown = recorded.steps.map((step) => ({
    line: step.line,
    pointer: step.marks.pointers.i?.at,
    checked: step.marks.ranges.checked,
    target: step.marks.vars.target,
  }));
  expect(shown).toEqual([
    {
      line: undefined,
      pointer: undefined,
      checked: undefined,
      target: undefined,
    },
    {
      line: 0,
      pointer: 0,
      checked: { target: 'a', from: 0, to: 0 },
      target: 5,
    },
    {
      line: 1,
      pointer: 0,
      checked: { target: 'a', from: 0, to: 0 },
      target: 5,
    },
    {
      line: 0,
      pointer: 1,
      checked: { target: 'a', from: 0, to: 1 },
      target: 5,
    },
    {
      line: 1,
      pointer: 1,
      checked: { target: 'a', from: 0, to: 1 },
      target: 5,
    },
    {
      line: 2,
      pointer: 1,
      checked: { target: 'a', from: 0, to: 1 },
      target: 5,
    },
  ]);
});

test('linear search is named Linear search', () => {
  const recorded = trace(linearSearchDef, { values: [3, 5], target: 5 });
  expect(recorded.algorithm.name).toBe('Linear search');
});

test('linear search shows its four-line pseudocode', () => {
  const recorded = trace(linearSearchDef, { values: [3, 5], target: 5 });
  expect(recorded.algorithm.pseudocode).toEqual([
    'for i from 0 to n-1',
    '  if a[i] == target',
    '    return i',
    'return -1',
  ]);
});

test('linear search ends an absent target on the failing loop check with i past the end and the whole array checked', () => {
  const recorded = trace(linearSearchDef, { values: [3], target: 5 });
  const { steps } = recorded;
  expect(steps.slice(steps.length - 2).map((step) => step.line)).toEqual([
    0, 3,
  ]);
  const last = steps[steps.length - 1];
  expect(last?.marks.pointers.i?.at).toBe(1);
  expect(last?.marks.ranges.checked).toEqual({ target: 'a', from: 0, to: 1 });
});

test('linear search on an empty array checks the loop once with i at 0, past the end', () => {
  const recorded = trace(linearSearchDef, { values: [], target: 5 });
  const shown = recorded.steps.map((step) => ({
    line: step.line,
    pointer: step.marks.pointers.i?.at,
  }));
  expect(shown).toEqual([
    { line: undefined, pointer: undefined },
    { line: 0, pointer: 0 },
    { line: 3, pointer: 0 },
  ]);
});

test('linear search starts from a default input that finds its target at index 4', () => {
  const { defaultInput } = linearSearchDef;
  if (defaultInput === undefined) throw new Error('expected a default input');
  const recorded = trace(linearSearchDef, defaultInput);
  expect({ result: recorded.result, steps: recorded.steps.length }).toEqual({
    result: 4,
    steps: 12,
  });
});

test('linear search shows n, target and i live, with i at n after the last check', () => {
  const recorded = trace(linearSearchDef, { values: [3, 5], target: 9 });
  expect(recorded.steps.slice(1).map((step) => step.marks.vars)).toEqual([
    { n: 2, target: 9, i: 0 },
    { n: 2, target: 9, i: 0 },
    { n: 2, target: 9, i: 1 },
    { n: 2, target: 9, i: 1 },
    { n: 2, target: 9, i: 2 },
    { n: 2, target: 9, i: 2 },
  ]);
});
