import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

function lint(script) {
  return spawnSync('npm', ['run', '--silent', script], { encoding: 'utf8' });
}

test('npm run lint:strict exits 0', () => {
  expect(lint('lint:strict').status).toBe(0);
});

test('npm run lint:all exits 0 while no rule is waiting for promotion', () => {
  expect(lint('lint:all').status).toBe(0);
});

function lintSource(source) {
  const directory = mkdtempSync(join(process.cwd(), 'lint-probe-'));
  try {
    const file = join(directory, 'probe.ts');
    writeFileSync(file, source);
    return spawnSync('./node_modules/.bin/biome', ['lint', file], {
      encoding: 'utf8',
    });
  } finally {
    rmSync(directory, { recursive: true });
  }
}

const ARRAY_MESSAGE =
  'Write an array of an inline object, union or function type as `Array<T>`, not `T[]`.';

test('strict lint set rejects an array of an inline object type and names Array<T>', () => {
  const result = lintSource('export type X = { a: string }[];\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(ARRAY_MESSAGE);
});

test('strict lint set rejects an array of a union type', () => {
  const result = lintSource('export type X = (string | number)[];\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(ARRAY_MESSAGE);
});

test('strict lint set rejects an array of a function type', () => {
  const result = lintSource('export type X = (() => void)[];\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(ARRAY_MESSAGE);
});

test('strict lint set accepts Array<{ a: string }>', () => {
  expect(lintSource('export type X = Array<{ a: string }>;\n').status).toBe(0);
});

test('strict lint set accepts string[]', () => {
  expect(lintSource('export type X = string[];\n').status).toBe(0);
});

test('strict lint set accepts User[]', () => {
  const source = 'interface User { id: string }\nexport type X = User[];\n';
  expect(lintSource(source).status).toBe(0);
});

const TR_MESSAGE =
  'Do not name a declaration `tr`: it is ambiguous. Spell it out, e.g. `recordedTrace` for a trace.';

test('strict lint set rejects a variable named tr', () => {
  const result = lintSource('export const tr = 1;\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(TR_MESSAGE);
});

test('strict lint set rejects a parameter named tr', () => {
  const result = lintSource('export const f = (tr: number) => tr;\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(TR_MESSAGE);
});

test('strict lint set rejects a destructured binding named tr', () => {
  const result = lintSource('export const { tr } = { tr: 1 };\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(TR_MESSAGE);
});

test('strict lint set rejects a loop variable named tr', () => {
  const result = lintSource('for (const tr of [1]) { console.log(tr); }\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(TR_MESSAGE);
});

test('strict lint set rejects a catch binding named tr', () => {
  const result = lintSource('try { f(); } catch (tr) { console.log(tr); }\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(TR_MESSAGE);
});

test('strict lint set accepts variables named trace and trackIds', () => {
  const source = 'export const trace = 1;\nexport const trackIds = 2;\n';
  expect(lintSource(source).status).toBe(0);
});

const SLICING_MESSAGE =
  'Do not count from the end with `.at(-n)` or `.slice(-n)`. Take the last element as `items[items.length - 1]` and a trailing subarray as `items.slice(items.length - n)`.';

test('strict lint set rejects .at(-1) and names length indexing', () => {
  const result = lintSource('export const x = [1].at(-1);\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(SLICING_MESSAGE);
});

test('strict lint set rejects .at(-2)', () => {
  const result = lintSource('export const x = [1].at(-2);\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(SLICING_MESSAGE);
});

test('strict lint set rejects .slice(-1)', () => {
  const result = lintSource('export const x = [1].slice(-1);\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(SLICING_MESSAGE);
});

test('strict lint set rejects .slice(-3)', () => {
  const result = lintSource('export const x = [1].slice(-3);\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(SLICING_MESSAGE);
});

test('strict lint set rejects .slice(-2, end) with an end argument', () => {
  const result = lintSource('export const x = [1, 2, 3].slice(-2, 3);\n');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(SLICING_MESSAGE);
});

test('strict lint set accepts .slice(0, -1) with a negative end only', () => {
  expect(lintSource('export const x = [1, 2].slice(0, -1);\n').status).toBe(0);
});

test('strict lint set accepts length-based last element and trailing slice', () => {
  const source =
    'const items = [1, 2, 3];\nexport const last = items[items.length - 1];\nexport const tail = items.slice(items.length - 2);\n';
  expect(lintSource(source).status).toBe(0);
});

const INDEXED_MESSAGE =
  "Do not reach for a type by indexed access, e.g. `Operation['op']`. Use the named type, exporting it where it is defined, or inline it, e.g. `'a' | 'b'`.";

test('strict lint set rejects an indexed-access type', () => {
  const source =
    "interface Operation { op: string }\nexport type X = Operation['op'];\n";
  const result = lintSource(source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(INDEXED_MESSAGE);
});

test('strict lint set rejects an indexed-access type by number', () => {
  const source =
    "declare function f(): { items: string[] };\nexport type X = ReturnType<typeof f>['items'][number];\n";
  const result = lintSource(source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(INDEXED_MESSAGE);
});

test('strict lint set accepts value indexing with a literal', () => {
  expect(
    lintSource('const items = [1];\nexport const x = items[0];\n').status,
  ).toBe(0);
});

function lintTestSource(fileName, source) {
  const directory = mkdtempSync(join(process.cwd(), 'lint-probe-'));
  try {
    const file = join(directory, fileName);
    writeFileSync(file, source);
    return spawnSync('./node_modules/.bin/biome', ['lint', file], {
      encoding: 'utf8',
    });
  } finally {
    rmSync(directory, { recursive: true });
  }
}

function lintRootTestDirSource(source) {
  const file = join(process.cwd(), 'test', `lint-probe-${process.pid}.ts`);
  writeFileSync(file, source);
  try {
    return spawnSync('./node_modules/.bin/biome', ['lint', file], {
      encoding: 'utf8',
    });
  } finally {
    unlinkSync(file);
  }
}

const LOOP_MESSAGE =
  'Do not loop in a test body. Spell each case out as its own assertion line, even when that repeats the matcher and the expected value.';
const EACH_MESSAGE =
  'Do not parametrise with `.each`. Spell each case out as its own `test` with a title naming the whole behavior.';
const DEFINED_MESSAGE =
  "Do not assert only that a value exists. Assert the exact value, e.g. `expect(actual).toBe('expected')` or `toEqual(expected)`.";

function inTest(body) {
  return `import { expect, test } from 'vitest';\ntest('x', () => {\n${body}\n});\n`;
}

test('strict lint set rejects a for...of loop in a test body and says to spell the cases out', () => {
  const source = inTest('for (const n of [1, 2]) { expect(n).toBe(n); }');
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects a for loop in a test body', () => {
  const source = inTest('for (let i = 0; i < 2; i++) { expect(i).toBe(i); }');
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects a for...in loop in a test body', () => {
  const source = inTest('for (const k in { a: 1 }) { expect(k).toBe(k); }');
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects a while loop in a test body', () => {
  const source = inTest('let i = 0; while (i < 2) { expect(i).toBe(i); i++; }');
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects a do...while loop in a test body', () => {
  const source = inTest(
    'let i = 0; do { expect(i).toBe(i); i++; } while (i < 2);',
  );
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects a loop in a test body in a .test.tsx file', () => {
  const source = inTest('for (const n of [1, 2]) { expect(n).toBe(n); }');
  const result = lintTestSource('probe.test.tsx', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects a loop in a test body in a file under test/', () => {
  const source = inTest('for (const n of [1, 2]) { expect(n).toBe(n); }');
  const result = lintRootTestDirSource(source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects forEach with an expect in a test body', () => {
  const source = inTest('[1, 2].forEach((n) => { expect(n).toBe(n); });');
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set accepts map without an expect in a test body', () => {
  const source = inTest(
    'const doubled = [1, 2].map((n) => n * 2);\nexpect(doubled).toEqual([2, 4]);',
  );
  expect(lintTestSource('probe.test.ts', source).status).toBe(0);
});

test('strict lint set accepts a loop in a non-test source file', () => {
  const source =
    'export function sum(a) { let s = 0; for (const n of a) { s += n; } return s; }\n';
  expect(lintTestSource('sum.ts', source).status).toBe(0);
});

test('strict lint set accepts a loop outside a test body in a test file', () => {
  const source =
    'export function sum(a) { let s = 0; for (const n of a) { s += n; } return s; }\n';
  expect(lintTestSource('probe.test.ts', source).status).toBe(0);
});

const GENERATE_MESSAGE =
  'Do not generate tests in a loop or iteration callback. Spell each case out as its own `test` with a title naming the whole behavior.';

test('strict lint set rejects a loop in a three-argument test body', () => {
  const source =
    "import { expect, test } from 'vitest';\ntest('x', () => {\nfor (const n of [1, 2]) { expect(n).toBe(n); }\n}, 1000);\n";
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects a loop in a test.skip body', () => {
  const source =
    "import { expect, test } from 'vitest';\ntest.skip('x', () => {\nfor (const n of [1, 2]) { expect(n).toBe(n); }\n});\n";
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects reduce with an initial value and an expect in a test body', () => {
  const source = inTest(
    '[1, 2].reduce((sum, n) => { expect(n).toBe(n); return sum + n; }, 0);',
  );
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(LOOP_MESSAGE);
});

test('strict lint set rejects a for...of generating tests in a describe', () => {
  const source =
    "import { describe, expect, test } from 'vitest';\ndescribe('d', () => {\nfor (const n of [1, 2]) { test('n', () => { expect(n).toBe(n); }); }\n});\n";
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(GENERATE_MESSAGE);
});

test('strict lint set rejects a forEach generating tests in a describe', () => {
  const source =
    "import { describe, expect, test } from 'vitest';\ndescribe('d', () => {\n[1, 2].forEach((n) => { test('n', () => { expect(n).toBe(n); }); });\n});\n";
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(GENERATE_MESSAGE);
});

test('strict lint set accepts test/contract.ts, which generates tests from pinned cases', () => {
  const result = spawnSync(
    './node_modules/.bin/biome',
    ['lint', 'test/contract.ts'],
    {
      encoding: 'utf8',
    },
  );
  expect(result.status).toBe(0);
});

test('strict lint set rejects test.each and says to spell the cases out', () => {
  const source =
    "import { test } from 'vitest';\ntest.each([1, 2])('x %s', () => {});\n";
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(EACH_MESSAGE);
});

test('strict lint set rejects it.each', () => {
  const source =
    "import { it } from 'vitest';\nit.each([1, 2])('x %s', () => {});\n";
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(EACH_MESSAGE);
});

test('strict lint set rejects describe.each', () => {
  const source =
    "import { describe } from 'vitest';\ndescribe.each([1, 2])('x %s', () => {});\n";
  const result = lintTestSource('probe.test.ts', source);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(EACH_MESSAGE);
});

test('strict lint set rejects toBeDefined and says to assert the exact value', () => {
  const result = lintTestSource(
    'probe.test.ts',
    inTest('expect(1).toBeDefined();'),
  );
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(DEFINED_MESSAGE);
});

test('strict lint set rejects not.toBeUndefined', () => {
  const result = lintTestSource(
    'probe.test.ts',
    inTest('expect(1).not.toBeUndefined();'),
  );
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(DEFINED_MESSAGE);
});

test('strict lint set accepts toBeUndefined and an exact value assertion', () => {
  const source = inTest(
    'expect(undefined).toBeUndefined();\nexpect(1).toBe(1);',
  );
  expect(lintTestSource('probe.test.ts', source).status).toBe(0);
});

test('strict lint set rejects forEach and names for...of', () => {
  const result = lintTestSource(
    'each.ts',
    'export function log(a) { a.forEach((n) => console.log(n)); }\n',
  );
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('Prefer for...of instead of forEach');
});

test('strict lint set accepts for...of', () => {
  const source =
    'export function log(a) { for (const n of a) { console.log(n); } }\n';
  expect(lintTestSource('of.ts', source).status).toBe(0);
});
