import { type InputField, setupFromInput, validateInput } from './input.js';
import { type ArrayTracer, Tracer } from './tracer.js';
import type { Trace } from './types.js';

export type EdgeCase<I> = { name: string; input: I };

/** One big-O figure, such as the worst-case time, and the reason for it. */
export type ComplexityEntry = { label: string; bigO: string; why: string };

/** One question a reader may have about an unclear case, and its answer. */
export type ClarifyingQuestion = { question: string; answer: string };

export type Complexity = {
  time: ComplexityEntry[];
  space: ComplexityEntry[];
  /** What each symbol in the big-O figures stands for, such as n. */
  terms: Array<{ symbol: string; meaning: string }>;
};

export type AlgorithmDef<
  I extends Record<string, unknown> = Record<string, unknown>,
  R = unknown,
> = {
  id: string;
  name: string;
  pseudocode: string[];
  input: InputField[];
  defaultInput?: I;
  edgeCases?: EdgeCase<I>[];
  complexity?: Complexity;
  clarifyingQuestions?: ClarifyingQuestion[];
  explanation?: string[];
  validate?(input: I): void;
  setup?(input: I): Record<string, number[]>;
  run(t: ArrayTracer, input: I): R;
};

export function trace<I extends Record<string, unknown>, R>(
  def: AlgorithmDef<I, R>,
  input: I,
  seed?: number,
): Trace<R> {
  validateInput(def.input, input);
  def.validate?.(input);
  const t = new Tracer(
    def.setup?.(input) ?? setupFromInput(def.input, input),
    seed,
  );
  const result = def.run(t, input);
  const { steps, stats } = t.finish();
  const out: Trace<R> = {
    version: 1,
    algorithm: {
      id: def.id,
      name: def.name,
      pseudocode: [...def.pseudocode],
    },
    input: structuredClone(input),
    steps,
    result,
    stats,
  };
  if (seed !== undefined) out.seed = seed;
  return out;
}
