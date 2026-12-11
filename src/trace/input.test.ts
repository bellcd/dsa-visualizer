import { describe, expect, test } from 'vitest';
import type { AlgorithmDef } from './index.js';
import { formFields, InputError, type InputField, trace } from './index.js';

function fail(fields: InputField[], input: Record<string, unknown>): string {
  const def: AlgorithmDef<Record<string, unknown>, undefined> = {
    id: 'x',
    name: 'X',
    pseudocode: [],
    input: fields,
    setup: () => ({ a: [] }),
    run: () => undefined,
  };
  try {
    trace(def, input);
  } catch (error) {
    if (error instanceof InputError) return error.message;
    throw error;
  }
  return 'no error';
}

const values: InputField = { name: 'values', kind: 'numberArray' };

describe('formFields', () => {
  test('an array field defaults to 0 to 64 integers from -99 to 99, unsorted', () => {
    expect(formFields([values])).toEqual([
      {
        name: 'values',
        kind: 'numberArray',
        minItems: 0,
        maxItems: 64,
        min: -99,
        max: 99,
        sorted: false,
      },
    ]);
  });

  test('a number field defaults to -99 to 99', () => {
    expect(formFields([{ name: 'k', kind: 'number' }])).toEqual([
      { name: 'k', kind: 'number', min: -99, max: 99 },
    ]);
  });

  test('a field override replaces only the limit it names', () => {
    expect(formFields([{ name: 'target', kind: 'number', max: 198 }])).toEqual([
      { name: 'target', kind: 'number', min: -99, max: 198 },
    ]);
  });

  test('a choice field keeps its options', () => {
    const field: InputField = {
      name: 'pivotChoice',
      kind: 'choice',
      options: ['first', 'last'],
    };
    expect(formFields([field])).toEqual([field]);
  });
});

describe('validation', () => {
  test('an array over 64 items names the field and the limit', () => {
    expect(fail([values], { values: new Array(65).fill(0) })).toBe(
      'values must hold 0 to 64 items, got 65',
    );
  });

  test('an array of 64 items passes', () => {
    expect(fail([values], { values: new Array(64).fill(0) })).toBe('no error');
  });

  test('an array under its minimum names the field', () => {
    const field: InputField = { ...values, minItems: 2 };
    expect(fail([field], { values: [1] })).toBe(
      'values must hold 2 to 64 items, got 1',
    );
  });

  test('an exact item count reads as exactly', () => {
    const field: InputField = { ...values, minItems: 5, maxItems: 5 };
    expect(fail([field], { values: [1] })).toBe(
      'values must hold exactly 5 items, got 1',
    );
  });

  test('an item out of range names its index', () => {
    expect(fail([values], { values: [1, 100] })).toBe(
      'values[1] must be an integer from -99 to 99, got 100',
    );
  });

  test('a fractional item is rejected', () => {
    expect(fail([values], { values: [1.5] })).toBe(
      'values[0] must be an integer from -99 to 99, got 1.5',
    );
  });

  test('a non-array value is rejected', () => {
    expect(fail([values], { values: 'abc' })).toBe(
      'values must be an array of numbers',
    );
  });

  test('a missing field is rejected', () => {
    expect(fail([values], {})).toBe('values must be an array of numbers');
  });

  test('an unsorted array is rejected when the field is sorted', () => {
    const field: InputField = { ...values, sorted: true };
    expect(fail([field], { values: [1, 5, 3] })).toBe(
      'values must be in ascending order, but values[1] is 5 and values[2] is 3',
    );
  });

  test('duplicates pass a sorted field', () => {
    const field: InputField = { ...values, sorted: true };
    expect(fail([field], { values: [1, 1, 2] })).toBe('no error');
  });

  test('a number out of its range names the field', () => {
    const field: InputField = { name: 'target', kind: 'number', max: 198 };
    expect(fail([field], { target: 199 })).toBe(
      'target must be an integer from -99 to 198, got 199',
    );
  });

  test('a number given as a string is rejected', () => {
    expect(fail([{ name: 'k', kind: 'number' }], { k: '3' })).toBe(
      'k must be an integer from -99 to 99, got "3"',
    );
  });

  test('a choice outside its options lists them', () => {
    const field: InputField = {
      name: 'pivotChoice',
      kind: 'choice',
      options: ['first', 'last'],
    };
    expect(fail([field], { pivotChoice: 'middle' })).toBe(
      'pivotChoice must be one of "first", "last", got "middle"',
    );
  });

  test('a choice inside its options passes', () => {
    const field: InputField = {
      name: 'pivotChoice',
      kind: 'choice',
      options: ['first', 'last'],
    };
    expect(fail([field], { pivotChoice: 'last' })).toBe('no error');
  });
});

describe('extra validate and setup', () => {
  const base: AlgorithmDef<{ values: number[] }, number[]> = {
    id: 'x',
    name: 'X',
    pseudocode: [],
    input: [values],
    run: (t) => t.array('a').values(),
  };

  test('the declared checks run before the extra validate', () => {
    const def = {
      ...base,
      validate() {
        throw new InputError('extra');
      },
    };
    expect(() => trace(def, { values: [100] })).toThrow(
      'values[0] must be an integer from -99 to 99, got 100',
    );
  });

  test('the extra validate runs when the declared checks pass', () => {
    const def = {
      ...base,
      validate() {
        throw new InputError('extra');
      },
    };
    expect(() => trace(def, { values: [1] })).toThrow('extra');
  });

  test('setup is derived for a single array field as structure a', () => {
    expect(trace(base, { values: [3, 1] }).result).toEqual([3, 1]);
  });

  test('a definition with two array fields must give its own setup', () => {
    const def: AlgorithmDef<{ values: number[]; more: number[] }, undefined> = {
      id: 'x',
      name: 'X',
      pseudocode: [],
      input: [values, { name: 'more', kind: 'numberArray' }],
      run: () => undefined,
    };
    expect(() => trace(def, { values: [], more: [] })).toThrow(
      'An algorithm needs its own setup unless it declares exactly one numberArray field',
    );
  });

  test('a given setup replaces the derived one', () => {
    const def = { ...base, setup: () => ({ a: [7] }) };
    expect(trace(def, { values: [3, 1] }).result).toEqual([7]);
  });
});
