import { expect, test } from 'vitest';
import {
  type AlgorithmDef,
  type ArrayTracer,
  trace,
} from '../src/trace/index.js';
import { changedFinalMarks } from './final-state.js';

type Input = { values: number[] };

function defThatEndsWith(
  finish: (t: ArrayTracer) => void,
): AlgorithmDef<Input, number> {
  return {
    id: 'final-marks-double',
    name: 'Final marks double',
    pseudocode: ['scan', 'return'],
    input: [{ name: 'values', kind: 'numberArray', minItems: 1, maxItems: 3 }],
    run(t) {
      t.array('a');
      t.line(0);
      t.pointer('i', 'a', 0);
      t.range('checked', 'a', 0, 1);
      t.setVar('found', true);
      t.step();
      t.line(1);
      finish(t);
      return 0;
    },
  };
}

const stepsOf = (def: AlgorithmDef<Input, number>) =>
  trace(def, { values: [1, 2] }).steps;

test('changedFinalMarks accepts a last step that keeps every mark', () => {
  expect(changedFinalMarks(stepsOf(defThatEndsWith(() => {})))).toEqual([]);
});

test('changedFinalMarks names a pointer cleared right before returning', () => {
  const def = defThatEndsWith((t) => t.pointer('i', 'a', null));
  expect(changedFinalMarks(stepsOf(def))).toEqual([
    'pointers i cleared on the last step',
  ]);
});

test('changedFinalMarks names a var whose value changes on the last step', () => {
  const def = defThatEndsWith((t) => t.setVar('found', false));
  expect(changedFinalMarks(stepsOf(def))).toEqual([
    'vars found changed on the last step',
  ]);
});

test('changedFinalMarks accepts a trace with fewer than two steps', () => {
  expect(changedFinalMarks([])).toEqual([]);
});
