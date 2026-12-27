import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import {
  type AlgorithmDef,
  type FormField,
  formFields,
  type Step,
  type Trace,
  trace,
  validateInput,
} from '../src/trace/index.js';
import { checkConsistency } from './consistency.js';
import { changedFinalMarks } from './final-state.js';
import {
  callerProblems,
  lastStepProblems,
  pausedFrameProblems,
  scopeProblems,
} from './frames.js';
import {
  indexVariables,
  inlineBranches,
  missingVariables,
  unpointedIndices,
  variablesAlwaysShown,
} from './pseudocode.js';
import { sortedWithoutUnsorted } from './unsorted-part.js';

const RUNS = 200;
const PROPERTY_TIMEOUT_MS = 60 * 1000;

function fieldArbitrary(field: FormField): fc.Arbitrary<unknown> {
  switch (field.kind) {
    case 'numberArray': {
      const items = fc.array(fc.integer({ min: field.min, max: field.max }), {
        minLength: field.minItems,
        maxLength: field.maxItems,
      });
      return field.sorted
        ? items.map((values) => values.toSorted((a, b) => a - b))
        : items;
    }
    case 'number':
      return fc.integer({ min: field.min, max: field.max });
    case 'choice':
      return fc.constantFrom(...field.options);
  }
}

export function inputArbitrary<I extends Record<string, unknown>>(
  def: AlgorithmDef<I, unknown>,
): fc.Arbitrary<I> {
  const shape = Object.fromEntries(
    formFields(def.input).map((field) => [field.name, fieldArbitrary(field)]),
  );
  // NOTE: The declaration is what defines I, so validating it is the check that the guard holds.
  return fc.record(shape).filter((input): input is I => {
    validateInput(def.input, input);
    return true;
  });
}

type Ctx<I> = { input: I; index: number; prev: Step | undefined };

type ContractSpec<I, R> = {
  /** Defaults to inputs generated from the algorithm's input declaration. */
  arbitrary?: fc.Arbitrary<I>;
  /** Throws (e.g. via `expect`) when the result is wrong for the input. */
  check(input: I, result: R): void;
  /** Throws when an algorithm-specific guarantee fails at a step. */
  guarantee(step: Step, ctx: Ctx<I>): void;
  /** Throws when the trace's stats exceed the bound for the input. */
  bounds(trace: Trace, input: I): void;
  /** Inputs that always run, besides the generated ones and the def's edge cases. */
  examples?: I[];
  /** Exact snapshots for known inputs. */
  pinned: Array<{ input: I; stats: Record<string, number>; result?: R }>;
};

export function algorithmContract<I extends Record<string, unknown>, R>(
  def: AlgorithmDef<I, R>,
  spec: ContractSpec<I, R>,
): void {
  const property = (body: (input: I) => void) => () => {
    fc.assert(fc.property(spec.arbitrary ?? inputArbitrary(def), body), {
      numRuns: RUNS,
      examples: [
        ...(def.edgeCases ?? []).map((edgeCase) => edgeCase.input),
        ...(spec.examples ?? []),
      ].map((input) => [input]),
    });
  };
  const run = (input: I): Trace<R> => trace(def, input);

  describe(`${def.id} contract`, { timeout: PROPERTY_TIMEOUT_MS }, () => {
    test(
      '1. the result is correct',
      property((input) => {
        spec.check(input, run(input).result);
      }),
    );

    test(
      '2. the trace is consistent',
      property((input) => {
        expect(checkConsistency(run(input))).toEqual([]);
      }),
    );

    test(
      '3. the guarantees hold on every step',
      property((input) => {
        const { steps } = run(input);
        for (const [index, step] of steps.entries()) {
          spec.guarantee(step, { input, index, prev: steps[index - 1] });
        }
      }),
    );

    test(
      '4. the counts stay within bounds',
      property((input) => {
        spec.bounds(run(input), input);
      }),
    );

    test(
      'the last step keeps the marks of the step before it',
      property((input) => {
        const problems = changedFinalMarks(run(input).steps);
        expect(problems.map((problem) => `${def.id}: ${problem}`)).toEqual([]);
      }),
    );

    test(
      'calls keep to their scope, give the caller its marks back, and leave only globals at the end',
      property((input) => {
        const { steps } = run(input);
        expect(
          [
            ...scopeProblems(steps),
            ...callerProblems(steps),
            ...pausedFrameProblems(steps),
            ...lastStepProblems(steps),
          ].map((problem) => `${def.id}: ${problem}`),
        ).toEqual([]);
      }),
    );

    test(
      'a sorted range always comes with an unsorted one covering the rest',
      property((input) => {
        expect(
          sortedWithoutUnsorted(run(input).steps).map(
            (problem) => `${def.id}: ${problem}`,
          ),
        ).toEqual([]);
      }),
    );

    test('the name and every pseudocode line have text', () => {
      expect(def.name.trim()).not.toBe('');
      expect(def.pseudocode.length).toBeGreaterThan(0);
      expect(def.pseudocode.filter((line) => line.trim() === '')).toEqual([]);
    });

    const alwaysShown = variablesAlwaysShown(
      def.pseudocode,
      formFields(def.input)
        .filter((field) => field.kind !== 'numberArray')
        .map((field) => field.name),
    );
    test(
      'every step shows n, the inputs, and the variables its line sets, as vars',
      property((input) => {
        expect(
          missingVariables(run(input).steps, def.pseudocode, alwaysShown),
        ).toEqual([]);
      }),
    );

    const indices = indexVariables(def.pseudocode);
    test(
      'every index variable has a pointer of the same name at its value',
      property((input) => {
        expect(unpointedIndices(run(input).steps, indices)).toEqual([]);
      }),
    );

    test("no pseudocode line puts a branch's code on its condition's line", () => {
      expect(inlineBranches(def.pseudocode)).toEqual([]);
    });

    if (def.complexity !== undefined) {
      const { time, space, terms } = def.complexity;
      test('every complexity figure has a label, a big O and a reason', () => {
        expect(time.length).toBeGreaterThan(0);
        expect(space.length).toBeGreaterThan(0);
        const blank = [...time, ...space].filter(
          (entry) =>
            entry.label.trim() === '' ||
            entry.bigO.trim() === '' ||
            entry.why.trim() === '',
        );
        expect(blank).toEqual([]);
      });

      test('every symbol in the complexity is defined', () => {
        const defined = terms
          .filter((term) => term.meaning.trim() !== '')
          .map((term) => term.symbol);
        const used = [...time, ...space].flatMap(
          (entry) => entry.bigO.match(/[A-Za-z]+/g) ?? [],
        );
        const undefinedSymbols = used.filter(
          (symbol) =>
            !['O', 'log'].includes(symbol) && !defined.includes(symbol),
        );
        expect(undefinedSymbols).toEqual([]);
      });
    }

    if (def.edgeCases !== undefined) {
      const edgeCases = def.edgeCases;
      test('the edge cases have distinct names and distinct inputs', () => {
        const names = edgeCases.map((edgeCase) => edgeCase.name.trim());
        const inputs = edgeCases.map((edgeCase) =>
          JSON.stringify(edgeCase.input),
        );
        expect(names.filter((name) => name === '')).toEqual([]);
        expect(new Set(names).size).toBe(names.length);
        expect(new Set(inputs).size).toBe(inputs.length);
      });

      test('the edge cases between them reach every pseudocode line', () => {
        const reached = new Set(
          edgeCases.flatMap((edgeCase) =>
            run(edgeCase.input).steps.map((step) => step.line),
          ),
        );
        const missed = def.pseudocode
          .map((_, line) => line)
          .filter((line) => !reached.has(line));
        expect(missed).toEqual([]);
      });
    }

    for (const pinned of spec.pinned) {
      test(`4. pinned counts: ${JSON.stringify(pinned.input)}`, () => {
        const recordedTrace = run(pinned.input);
        expect(recordedTrace.stats).toEqual(pinned.stats);
        if ('result' in pinned)
          expect(recordedTrace.result).toEqual(pinned.result);
      });
    }
  });
}
