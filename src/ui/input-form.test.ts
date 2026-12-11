import { describe, expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { InputError, type InputField, validateInput } from '../trace/index.js';
import {
  inputFromTexts,
  randomInput,
  textsFromInput,
  traceFromTexts,
} from './input-form.js';

const fiveValues = {
  name: 'values',
  kind: 'numberArray',
  minItems: 5,
  maxItems: 5,
} as const;

describe('inputFromTexts', () => {
  test('inputFromTexts reads comma-separated numbers with any spacing', () => {
    expect(inputFromTexts([fiveValues], { values: '5,2 , -8,  1,9' })).toEqual({
      values: [5, 2, -8, 1, 9],
    });
  });

  test('inputFromTexts reads empty text as an empty array', () => {
    expect(inputFromTexts([fiveValues], { values: '  ' })).toEqual({
      values: [],
    });
  });

  test('inputFromTexts reads a number field and passes a choice through', () => {
    const fields: InputField[] = [
      { name: 'target', kind: 'number' },
      { name: 'order', kind: 'choice', options: ['asc', 'desc'] },
    ];
    expect(inputFromTexts(fields, { target: ' 12', order: 'desc' })).toEqual({
      target: 12,
      order: 'desc',
    });
  });
});

test('textsFromInput writes arrays as comma-separated numbers', () => {
  expect(textsFromInput([fiveValues], { values: [5, 2, 8, -3, 9] })).toEqual({
    values: '5, 2, 8, -3, 9',
  });
});

describe('randomInput', () => {
  test('randomInput gives the same input for the same seed', () => {
    expect(randomInput([fiveValues], 1)).toEqual({
      values: [25, -99, 5, 96, 93],
    });
  });

  test('randomInput gives a different input for a different seed', () => {
    expect(randomInput([fiveValues], 2)).toEqual({
      values: [47, -35, -43, 8, 75],
    });
  });

  test('randomInput fills number and choice fields within their declaration', () => {
    const fields: InputField[] = [
      { name: 'k', kind: 'number' },
      { name: 'c', kind: 'choice', options: ['a', 'b'] },
    ];
    expect(randomInput(fields, 7)).toEqual({ k: -97, c: 'a' });
  });

  test('randomInput sorts a field declared sorted', () => {
    const sortedField = { ...fiveValues, sorted: true } as const;
    const input = randomInput([sortedField], 1);
    expect(() => validateInput([sortedField], input)).not.toThrow();
  });
});

describe('traceFromTexts', () => {
  const seed = 3;

  test('traceFromTexts records the trace for valid text', () => {
    const outcome = traceFromTexts({
      def: demoSwapDef,
      texts: { values: '5, 2, 8, 1, 9' },
      seed,
    });
    expect(outcome.kind).toBe('trace');
  });

  test('traceFromTexts reports text that is not a number as an error with no trace', () => {
    const outcome = traceFromTexts({
      def: demoSwapDef,
      texts: { values: '5, x, 8, 1, 9' },
      seed,
    });
    expect(outcome).toEqual({
      kind: 'error',
      message: 'values[1] must be a whole number, got "x"',
    });
  });

  test('traceFromTexts reports the declared item count as an error with no trace', () => {
    const outcome = traceFromTexts({
      def: demoSwapDef,
      texts: { values: '5, 2' },
      seed,
    });
    expect(outcome).toEqual({
      kind: 'error',
      message: 'values must hold exactly 5 items, got 2',
    });
  });

  test("traceFromTexts reports the algorithm's own validate error", () => {
    const outcome = traceFromTexts({
      def: {
        ...demoSwapDef,
        validate() {
          throw new InputError('values must not repeat');
        },
      },
      texts: { values: '5, 2, 8, 1, 9' },
      seed,
    });
    expect(outcome).toEqual({
      kind: 'error',
      message: 'values must not repeat',
    });
  });
});
