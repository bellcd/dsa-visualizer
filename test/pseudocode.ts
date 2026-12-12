import type { Step } from '../src/trace/index.js';

const CONDITION = /^(?:else\s+if|if|while)\b/;

// NOTE: A branch's code goes on its own line under the condition, because many readers find `if x: y` and `else y` hard to follow.
function putsCodeOnConditionLine(line: string): boolean {
  const text = line.trim();
  if (/^else\b(?!\s+if\b)\s*:?\s*[^\s:]/.test(text)) return true;
  if (/\bthen\s+\S/.test(text)) return true;
  if (CONDITION.test(text)) {
    return (
      /:\s*\S/.test(text) ||
      /\b(?:return|break|continue)\b/.test(text) ||
      /[^=!<>]=[^=]/.test(text)
    );
  }
  return /\S\s+if\b/.test(text);
}

/** The pseudocode lines that put a branch's code on the same line as its condition. */
export function inlineBranches(pseudocode: readonly string[]): string[] {
  return pseudocode.filter(putsCodeOnConditionLine);
}

const ASSIGNED = /(?<![\w\]])([A-Za-z_]\w*)\s*[-+*/]?=(?!=)/g;
const LOOP_VARIABLE = /\bfor\s+([A-Za-z_]\w*)\b/g;

/** The variables a pseudocode line sets: each `x = …` or `x += …`, and each `for x …`. */
export function variablesSetOn(line: string): string[] {
  return [
    ...[...line.matchAll(ASSIGNED)].map((match) => match[1] ?? ''),
    ...[...line.matchAll(LOOP_VARIABLE)].map((match) => match[1] ?? ''),
  ];
}

/** The variables every step after the first shows: n and each input the pseudocode names, other than the arrays. */
export function variablesAlwaysShown(
  pseudocode: readonly string[],
  inputNames: readonly string[],
): string[] {
  const named = (name: string) =>
    pseudocode.some((line) => new RegExp(`\\b${name}\\b`).test(line));
  return ['n', ...inputNames].filter(named);
}

/** Each step that doesn't show a variable it should, as `step k: name`. */
export function missingVariables(
  steps: readonly Step[],
  pseudocode: readonly string[],
  alwaysShown: readonly string[],
): string[] {
  return steps.flatMap((step, index) => {
    if (index === 0) return [];
    const line = step.line === undefined ? '' : (pseudocode[step.line] ?? '');
    const expected = [...alwaysShown, ...variablesSetOn(line)];
    return expected
      .filter((name) => !(name in step.marks.vars))
      .map((name) => `step ${index}: ${name}`);
  });
}

const ELEMENT = /[A-Za-z_]\w*\[([^\]]*)\]/g;
const NAME = /[A-Za-z_]\w*/g;
const ASSIGNMENT =
  /([A-Za-z_]\w*)\s*[-+*/]?=(?!=)\s*(.*?)(?=,\s*[A-Za-z_]\w*\s*[-+*/]?=(?!=)|$)/g;
const LOOP = /\bfor\s+([A-Za-z_]\w*)\b(.*)$/;

const namesIn = (text: string) => text.match(NAME) ?? [];

/**
 * The variables that hold an index into an array: each one used inside `a[…]`, and each one
 * set from n or from another index, such as `lo = mid + 1` or `for i from 0 to n-1`.
 * A value read out of the array isn't an index: `cur = a[i]` doesn't make cur one.
 */
export function indexVariables(pseudocode: readonly string[]): string[] {
  const indices = new Set(
    pseudocode.flatMap((line) =>
      [...line.matchAll(ELEMENT)].flatMap((match) => namesIn(match[1] ?? '')),
    ),
  );
  indices.delete('n');
  const derived = pseudocode.flatMap((line) => {
    const loop = line.match(LOOP);
    const assignments = [...line.matchAll(ASSIGNMENT)].map(
      (match): [string, string] => [match[1] ?? '', match[2] ?? ''],
    );
    return loop === null
      ? assignments
      : [...assignments, [loop[1] ?? '', loop[2] ?? '']];
  });
  const isIndex = (name: string) => name === 'n' || indices.has(name);
  let grew = true;
  while (grew) {
    const found = derived.filter(
      ([name, source]) =>
        name !== 'n' &&
        !indices.has(name) &&
        namesIn(source.replace(ELEMENT, '')).some(isIndex),
    );
    for (const [name] of found) indices.add(name);
    grew = found.length > 0;
  }
  return pseudocode
    .flatMap(variablesSetOn)
    .concat([...indices])
    .filter((name, at, all) => indices.has(name) && all.indexOf(name) === at);
}

/** Each step that shows an index variable without a pointer of the same name at its value. */
export function unpointedIndices(
  steps: readonly Step[],
  indices: readonly string[],
): string[] {
  return steps.flatMap((step, index) =>
    indices
      .filter((name) => name in step.marks.vars)
      .filter((name) => step.marks.pointers[name]?.at !== step.marks.vars[name])
      .map((name) => `step ${index}: ${name}`),
  );
}
