import fc from 'fast-check';
import { expect, test } from 'vitest';
import { algorithmContract } from '../../test/contract.js';
import { returns } from '../../test/frames.js';
import { trace } from '../trace/index.js';
import { permutationsBacktrackingDef } from './permutations-backtracking.js';

function insertEverywhere(first: number, rest: number[]): number[][] {
  return Array.from({ length: rest.length + 1 }, (_, at) => [
    ...rest.slice(0, at),
    first,
    ...rest.slice(at),
  ]);
}

function referencePermutations(values: number[]): number[][] {
  const [first, ...rest] = values;
  if (first === undefined) return [[]];
  return referencePermutations(rest).flatMap((ordering) =>
    insertEverywhere(first, ordering),
  );
}

const asSortedText = (orderings: number[][]): string[] =>
  orderings.map((ordering) => ordering.join(',')).toSorted();

const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

algorithmContract(permutationsBacktrackingDef, {
  arbitrary: fc.record({
    values: fc.array(fc.integer({ min: -99, max: 99 }), {
      minLength: 0,
      maxLength: 4,
    }),
  }),
  check({ values }, result) {
    expect(result).toHaveLength(factorial(values.length));
    expect(asSortedText(result)).toEqual(
      asSortedText(referencePermutations(values)),
    );
  },
  guarantee(step, { input }) {
    const items = step.state.a;
    if (items?.kind !== 'array') throw new Error('expected array a');
    expect(
      items.items.map((item) => item.value).toSorted((x, y) => x - y),
    ).toEqual(input.values.toSorted((x, y) => x - y));
  },
  bounds(recordedTrace, { values }) {
    expect(recordedTrace.stats.compares).toBe(0);
    const last = recordedTrace.steps[recordedTrace.steps.length - 1];
    expect(last?.marks.vars.found).toBe(factorial(values.length));
  },
  pinned: [
    {
      input: { values: [] },
      stats: { compares: 0, swaps: 0, sets: 0 },
      result: [[]],
    },
    {
      input: { values: [1] },
      stats: { compares: 0, swaps: 2, sets: 0 },
      result: [[1]],
    },
    {
      input: { values: [1, 2] },
      stats: { compares: 0, swaps: 8, sets: 0 },
      result: [
        [1, 2],
        [2, 1],
      ],
    },
    {
      input: { values: [1, 2, 3] },
      stats: { compares: 0, swaps: 30, sets: 0 },
      result: [
        [1, 2, 3],
        [1, 3, 2],
        [2, 1, 3],
        [2, 3, 1],
        [3, 2, 1],
        [3, 1, 2],
      ],
    },
  ],
});

test('permutations-backtracking finishes five items under the 10,000 step cap', () => {
  const recordedTrace = trace(permutationsBacktrackingDef, {
    values: [5, 4, 3, 2, 1],
  });
  expect(recordedTrace.steps.length).toBeLessThan(10_000);
  expect(recordedTrace.result).toHaveLength(120);
});

test('permutations-backtracking returns every call with the array as it was when the call was made', () => {
  const { steps } = trace(permutationsBacktrackingDef, { values: [4, 5, 6] });
  const changed = returns(steps).filter(
    ({ calledAt, returnedAt }) =>
      JSON.stringify(steps[calledAt]?.state) !==
      JSON.stringify(steps[returnedAt]?.state),
  );
  expect(changed).toEqual([]);
});

test('permutations-backtracking names the permutation it adds in the note', () => {
  const { steps } = trace(permutationsBacktrackingDef, { values: [1, 2] });
  const notes = steps.flatMap((step) =>
    step.note === undefined ? [] : [step.note],
  );
  expect(notes).toEqual(['found 1, 2', 'found 2, 1']);
});

test('permutations-backtracking shows a call as the call line, the header line, the call, then the call line again', () => {
  const { steps } = trace(permutationsBacktrackingDef, { values: [1] });
  expect(steps.map((step) => step.line)).toEqual([
    undefined,
    0,
    1,
    2,
    5,
    6,
    7,
    1,
    2,
    3,
    4,
    7,
    8,
    5,
    0,
    0,
  ]);
});

test('permutations-backtracking gives each call its own start, i and fixed range, and keeps n and found for all', () => {
  const { steps } = trace(permutationsBacktrackingDef, { values: [1] });
  const header = steps[7];
  const back = steps[11];
  expect(header?.marks).toEqual({
    pointers: { start: { target: 'a', at: 1 } },
    ranges: {},
    tags: {},
    vars: { n: 1, found: 0, start: 1 },
  });
  expect(back?.marks).toEqual({
    pointers: { start: { target: 'a', at: 0 }, i: { target: 'a', at: 0 } },
    ranges: { fixed: { target: 'a', from: 0, to: 0 } },
    tags: {},
    vars: { n: 1, found: 1, start: 0, i: 0 },
  });
});

test('permutations-backtracking ends with only the globals once the outermost call returns', () => {
  const { steps } = trace(permutationsBacktrackingDef, { values: [1, 2] });
  const last = steps[steps.length - 1];
  expect(last).toMatchObject({
    marks: {
      pointers: {},
      ranges: {},
      tags: {},
      vars: { n: 2, found: 2 },
    },
    frames: [],
  });
  expect(last?.active).toBeUndefined();
});
