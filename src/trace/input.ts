import { InputError } from './errors.js';

const DEFAULT_MIN_ITEMS = 0;
const DEFAULT_MAX_ITEMS = 64;
const DEFAULT_MIN_VALUE = -99;
const DEFAULT_MAX_VALUE = 99;

export type NumberArrayField = {
  name: string;
  kind: 'numberArray';
  minItems?: number;
  maxItems?: number;
  min?: number;
  max?: number;
  sorted?: boolean;
};

export type NumberField = {
  name: string;
  kind: 'number';
  min?: number;
  max?: number;
};

export type ChoiceField = {
  name: string;
  kind: 'choice';
  options: string[];
};

export type InputField = NumberArrayField | NumberField | ChoiceField;

export type FormField =
  | (Required<NumberArrayField> & { sorted: boolean })
  | Required<NumberField>
  | ChoiceField;

function resolveField(field: InputField): FormField {
  switch (field.kind) {
    case 'numberArray':
      return {
        name: field.name,
        kind: 'numberArray',
        minItems: field.minItems ?? DEFAULT_MIN_ITEMS,
        maxItems: field.maxItems ?? DEFAULT_MAX_ITEMS,
        min: field.min ?? DEFAULT_MIN_VALUE,
        max: field.max ?? DEFAULT_MAX_VALUE,
        sorted: field.sorted ?? false,
      };
    case 'number':
      return {
        name: field.name,
        kind: 'number',
        min: field.min ?? DEFAULT_MIN_VALUE,
        max: field.max ?? DEFAULT_MAX_VALUE,
      };
    case 'choice':
      return field;
  }
}

export function formFields(fields: InputField[]): FormField[] {
  return fields.map(resolveField);
}

function readNumberArray(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  if (!value.every((item): item is number => typeof item === 'number')) {
    return undefined;
  }
  return value;
}

function describeCount(minItems: number, maxItems: number): string {
  if (minItems === maxItems) return `exactly ${maxItems} items`;
  return `${minItems} to ${maxItems} items`;
}

function checkInteger(
  label: string,
  value: unknown,
  min: number,
  max: number,
): void {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new InputError(
      `${label} must be an integer from ${min} to ${max}, got ${JSON.stringify(value)}`,
    );
  }
}

function checkArray(field: Required<NumberArrayField>, value: unknown): void {
  const items = readNumberArray(value);
  if (items === undefined) {
    throw new InputError(`${field.name} must be an array of numbers`);
  }
  if (items.length < field.minItems || items.length > field.maxItems) {
    throw new InputError(
      `${field.name} must hold ${describeCount(field.minItems, field.maxItems)}, got ${items.length}`,
    );
  }
  for (const [index, item] of items.entries()) {
    checkInteger(`${field.name}[${index}]`, item, field.min, field.max);
  }
  if (!field.sorted) return;
  for (const [index, item] of items.entries()) {
    const previous = items[index - 1];
    if (previous !== undefined && previous > item) {
      throw new InputError(
        `${field.name} must be in ascending order, but ${field.name}[${index - 1}] is ${previous} and ${field.name}[${index}] is ${item}`,
      );
    }
  }
}

export function validateInput(
  fields: InputField[],
  input: Record<string, unknown>,
): void {
  for (const field of formFields(fields)) {
    const value = input[field.name];
    switch (field.kind) {
      case 'numberArray':
        checkArray(field, value);
        break;
      case 'number':
        checkInteger(field.name, value, field.min, field.max);
        break;
      case 'choice':
        if (typeof value !== 'string' || !field.options.includes(value)) {
          throw new InputError(
            `${field.name} must be one of ${field.options.map((option) => JSON.stringify(option)).join(', ')}, got ${JSON.stringify(value)}`,
          );
        }
        break;
    }
  }
}

export function setupFromInput(
  fields: InputField[],
  input: Record<string, unknown>,
): Record<string, number[]> {
  const arrayFields = fields.filter((field) => field.kind === 'numberArray');
  const [arrayField, ...others] = arrayFields;
  if (arrayField === undefined || others.length > 0) {
    throw new Error(
      'An algorithm needs its own setup unless it declares exactly one numberArray field',
    );
  }
  const values = readNumberArray(input[arrayField.name]);
  if (values === undefined) {
    throw new InputError(`${arrayField.name} must be an array of numbers`);
  }
  return { a: values };
}
