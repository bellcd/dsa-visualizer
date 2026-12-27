import { expect, test } from 'vitest';
import {
  type AlgorithmDef,
  type ArrayTracer,
  trace,
} from '../src/trace/index.js';
import { sortedWithoutUnsorted } from './unsorted-part.js';

type Input = { values: number[] };

function defThatShows(
  show: (t: ArrayTracer) => void,
): AlgorithmDef<Input, number> {
  return {
    id: 'unsorted-part-double',
    name: 'Unsorted part double',
    pseudocode: ['show'],
    input: [{ name: 'values', kind: 'numberArray', minItems: 4, maxItems: 4 }],
    run(t) {
      t.array('a');
      t.line(0);
      show(t);
      t.step();
      return 0;
    },
  };
}

const problemsOf = (def: AlgorithmDef<Input, number>) =>
  sortedWithoutUnsorted(trace(def, { values: [1, 2, 3, 4] }).steps);

test('sortedWithoutUnsorted accepts sorted and unsorted that split the array', () => {
  const def = defThatShows((t) => {
    t.range('sorted', 'a', 3, 4);
    t.range('unsorted', 'a', 0, 3);
  });
  expect(problemsOf(def)).toEqual([]);
});

test('sortedWithoutUnsorted accepts an empty unsorted part beside a full sorted part', () => {
  const def = defThatShows((t) => {
    t.range('sorted', 'a', 0, 4);
    t.range('unsorted', 'a', 0, 0);
  });
  expect(problemsOf(def)).toEqual([]);
});

test('sortedWithoutUnsorted accepts a trace that shows no sorted range', () => {
  expect(problemsOf(defThatShows(() => {}))).toEqual([]);
});

test('sortedWithoutUnsorted names a step that shows sorted alone', () => {
  const def = defThatShows((t) => t.range('sorted', 'a', 2, 4));
  expect(problemsOf(def)).toEqual([
    'step 1 shows sorted without unsorted',
    'step 2 shows sorted without unsorted',
  ]);
});

test('sortedWithoutUnsorted names a step whose parts overlap', () => {
  const def = defThatShows((t) => {
    t.range('sorted', 'a', 2, 4);
    t.range('unsorted', 'a', 0, 3);
  });
  expect(problemsOf(def)).toEqual([
    'step 1 shows sorted and unsorted overlapping or leaving a gap',
    'step 2 shows sorted and unsorted overlapping or leaving a gap',
  ]);
});

test('sortedWithoutUnsorted names a step whose parts leave a gap', () => {
  const def = defThatShows((t) => {
    t.range('sorted', 'a', 3, 4);
    t.range('unsorted', 'a', 0, 2);
  });
  expect(problemsOf(def)).toEqual([
    'step 1 shows sorted and unsorted overlapping or leaving a gap',
    'step 2 shows sorted and unsorted overlapping or leaving a gap',
  ]);
});
