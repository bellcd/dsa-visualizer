import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { trace } from '../trace/index.js';
import { stepSentence } from './step-sentence.js';

const demoTrace = trace(demoSwapDef, { values: [5, 2, -8, 1, 12] });

function sentenceAt(index: number): string {
  const step = demoTrace.steps[index];
  if (step === undefined) throw new Error(`no step ${index}`);
  return stepSentence(step);
}

test('stepSentence gives the algorithm note when the step has one', () => {
  expect(sentenceAt(1)).toBe('compare the first two');
});

test('stepSentence says the input was loaded on a first step without a note', () => {
  expect(sentenceAt(0)).toBe('Start with the input as given.');
});

test('stepSentence names the swapped slots on a swap without a note', () => {
  expect(sentenceAt(2)).toBe('Swap a[0] and a[1].');
});

test('stepSentence names both values of a compare without a note', () => {
  const step = demoTrace.steps[1];
  if (step === undefined) throw new Error('no step 1');
  expect(stepSentence({ ...step, note: undefined })).toBe(
    'Compare a[0] (5) with a[1] (2): the first is greater than the second.',
  );
});

test('stepSentence says what a set replaced', () => {
  const step = demoTrace.steps[0];
  if (step === undefined) throw new Error('no step 0');
  const set = { op: 'set', target: 'a', i: 2, value: 9, prev: -8 } as const;
  expect(stepSentence({ ...step, operation: set })).toBe(
    'Set a[2] to 9, replacing -8.',
  );
});

test('stepSentence describes a compareValue without a note', () => {
  const step = demoTrace.steps[0];
  if (step === undefined) throw new Error('no step 0');
  const compare = {
    op: 'compareValue',
    target: 'a',
    i: 0,
    value: 5,
    result: 0,
  } as const;
  expect(stepSentence({ ...step, operation: compare })).toBe(
    'Compare a[0] (5) with 5: it is equal to 5.',
  );
});

test('stepSentence describes a mark and a done step without a note', () => {
  const step = demoTrace.steps[0];
  if (step === undefined) throw new Error('no step 0');
  expect(stepSentence({ ...step, operation: { op: 'mark' } })).toBe(
    'Move the marks.',
  );
  expect(stepSentence({ ...step, operation: { op: 'done' } })).toBe('Done.');
});
