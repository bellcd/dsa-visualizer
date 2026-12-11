import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import type { AlgorithmDef } from '../src/trace/index.js';
import { inputArbitrary } from './contract.js';

type Input = { values: number[]; target: number; pivot: string };

const def: AlgorithmDef<Input, undefined> = {
  id: 'x',
  name: 'X',
  pseudocode: [],
  input: [
    {
      name: 'values',
      kind: 'numberArray',
      minItems: 2,
      maxItems: 6,
      min: -5,
      max: 5,
      sorted: true,
    },
    { name: 'target', kind: 'number', min: 10, max: 20 },
    { name: 'pivot', kind: 'choice', options: ['first', 'last'] },
  ],
  run: () => undefined,
};

const RUNS = 200;

describe('inputArbitrary', () => {
  test('inputArbitrary generates ascending arrays for sorted fields', () => {
    fc.assert(
      fc.property(inputArbitrary(def), ({ values }) => {
        expect(values).toEqual(values.toSorted((a, b) => a - b));
      }),
      { numRuns: RUNS },
    );
  });

  test('inputArbitrary draws choice fields from their options', () => {
    fc.assert(
      fc.property(inputArbitrary(def), ({ pivot }) => {
        expect(['first', 'last']).toContain(pivot);
      }),
      { numRuns: RUNS },
    );
  });

  test('inputArbitrary keeps array item counts within minItems and maxItems', () => {
    fc.assert(
      fc.property(inputArbitrary(def), ({ values }) => {
        expect(values.length).toBeGreaterThanOrEqual(2);
        expect(values.length).toBeLessThanOrEqual(6);
      }),
      { numRuns: RUNS },
    );
  });

  test('inputArbitrary keeps array item values within min and max', () => {
    fc.assert(
      fc.property(inputArbitrary(def), ({ values }) => {
        expect(Math.min(...values)).toBeGreaterThanOrEqual(-5);
        expect(Math.max(...values)).toBeLessThanOrEqual(5);
      }),
      { numRuns: RUNS },
    );
  });

  test('inputArbitrary keeps number fields within min and max', () => {
    fc.assert(
      fc.property(inputArbitrary(def), ({ target }) => {
        expect(target).toBeGreaterThanOrEqual(10);
        expect(target).toBeLessThanOrEqual(20);
      }),
      { numRuns: RUNS },
    );
  });
});
