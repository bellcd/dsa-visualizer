import {
  type AlgorithmDef,
  type FormField,
  formFields,
  InputError,
  type InputField,
  seededRng,
  type Trace,
  TraceLimitExceeded,
  trace,
} from '../trace/index.js';

export type FormTexts = Record<string, string>;

type TraceOutcome =
  | { kind: 'trace'; trace: Trace }
  | { kind: 'error'; message: string };

const RANDOM_MIN_ITEMS = 3;
const RANDOM_MAX_ITEMS = 10;

function parseInteger(label: string, text: string): number {
  const trimmed = text.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    throw new InputError(`${label} must be a whole number, got "${trimmed}"`);
  }
  return Number(trimmed);
}

function parseField(field: InputField, text: string): unknown {
  switch (field.kind) {
    case 'numberArray': {
      if (text.trim() === '') return [];
      return text
        .split(',')
        .map((part, index) => parseInteger(`${field.name}[${index}]`, part));
    }
    case 'number':
      return parseInteger(field.name, text);
    case 'choice':
      return text;
  }
}

function inputFromTexts(
  fields: InputField[],
  texts: FormTexts,
): Record<string, unknown> {
  return Object.fromEntries(
    fields.map((field) => [
      field.name,
      parseField(field, texts[field.name] ?? ''),
    ]),
  );
}

export function textsFromInput(
  fields: InputField[],
  input: Record<string, unknown>,
): FormTexts {
  return Object.fromEntries(
    fields.map((field) => {
      const value = input[field.name];
      return [field.name, Array.isArray(value) ? value.join(', ') : `${value}`];
    }),
  );
}

type IntegerBetween = (min: number, max: number) => number;

function randomValue(
  field: FormField,
  integerBetween: IntegerBetween,
): unknown {
  switch (field.kind) {
    case 'numberArray': {
      const within = (count: number) =>
        Math.min(field.maxItems, Math.max(field.minItems, count));
      const length = integerBetween(
        within(RANDOM_MIN_ITEMS),
        within(RANDOM_MAX_ITEMS),
      );
      const values = Array.from({ length }, () =>
        integerBetween(field.min, field.max),
      );
      return field.sorted ? values.toSorted((a, b) => a - b) : values;
    }
    case 'number':
      return integerBetween(field.min, field.max);
    case 'choice':
      return field.options[integerBetween(0, field.options.length - 1)];
  }
}

export function randomInput(
  fields: InputField[],
  seed: number,
): Record<string, unknown> {
  const next = seededRng(seed);
  const integerBetween: IntegerBetween = (min, max) =>
    min + Math.floor(next() * (max - min + 1));
  return Object.fromEntries(
    formFields(fields).map((field) => [
      field.name,
      randomValue(field, integerBetween),
    ]),
  );
}

export function traceFromTexts(params: {
  def: AlgorithmDef<Record<string, unknown>, unknown>;
  texts: FormTexts;
  seed: number;
}): TraceOutcome {
  const { def, texts, seed } = params;
  try {
    const input = inputFromTexts(def.input, texts);
    return { kind: 'trace', trace: trace(def, input, seed) };
  } catch (error) {
    if (error instanceof InputError || error instanceof TraceLimitExceeded) {
      return { kind: 'error', message: error.message };
    }
    throw error;
  }
}
