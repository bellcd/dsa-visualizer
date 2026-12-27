import { describe, expect, test } from 'vitest';
import {
  type AlgorithmDef,
  type ArrayTracer,
  trace,
} from '../src/trace/index.js';
import {
  callerProblems,
  lastStepProblems,
  pausedFrameProblems,
  returns,
  scopeProblems,
} from './frames.js';

type Input = { values: number[] };

const nestedDef: AlgorithmDef<Input, null> = {
  id: 'nested-calls',
  name: 'Nested calls',
  pseudocode: [
    'outer(0)',
    'function outer(depth)',
    '  inner(depth + 1)',
    'function inner(depth)',
  ],
  input: [{ name: 'values', kind: 'numberArray', minItems: 1, maxItems: 3 }],
  run(t: ArrayTracer) {
    t.setVar('n', 1);
    t.line(0);
    t.call(
      {
        name: 'outer',
        args: [{ name: 'depth', value: 0 }],
        callLine: 0,
        headerLine: 1,
      },
      () => {
        t.pointer('p', 'a', 0);
        t.range('seen', 'a', 0, 1);
        t.setVar('local', 5);
        t.tag('a', 0, 'marked');
        t.call(
          {
            name: 'inner',
            args: [{ name: 'depth', value: 1 }],
            callLine: 2,
            headerLine: 3,
          },
          () => {
            t.pointer('p', 'a', 0);
          },
        );
      },
    );
    return null;
  },
};

const recorded = () => trace(nestedDef, { values: [4] });

describe('calls in a trace', () => {
  test('a clean nested trace has no scope, caller or frame problems', () => {
    const { steps } = recorded();
    expect([
      ...scopeProblems(steps),
      ...callerProblems(steps),
      ...pausedFrameProblems(steps),
      ...lastStepProblems(steps),
    ]).toEqual([]);
  });

  test('returns pairs each call step with the step back on its call line', () => {
    expect(returns(recorded().steps)).toEqual([
      { calledAt: 3, returnedAt: 5 },
      { calledAt: 1, returnedAt: 6 },
    ]);
  });

  test('scopeProblems reports a call that starts with a variable besides its arguments', () => {
    const { steps } = recorded();
    const header = steps[2];
    if (header?.active === undefined) throw new Error('expected a call');
    header.active.marks.vars.extra = 1;
    expect(scopeProblems(steps)).toContain(
      'step 2: a new call starts with more than its arguments',
    );
  });

  test('scopeProblems reports a call that starts with a range', () => {
    const { steps } = recorded();
    const header = steps[2];
    if (header?.active === undefined) throw new Error('expected a call');
    header.active.marks.ranges.seen = { target: 'a', from: 0, to: 1 };
    expect(scopeProblems(steps)).toContain(
      'step 2: a new call starts with a range',
    );
  });

  test('scopeProblems reports a call that starts with a pointer that is not an argument', () => {
    const { steps } = recorded();
    const header = steps[2];
    if (header?.active === undefined) throw new Error('expected a call');
    header.active.marks.pointers.p = { target: 'a', at: 0 };
    expect(scopeProblems(steps)).toContain(
      "step 2: a new call starts with a pointer that isn't an argument",
    );
  });

  test('scopeProblems reports a tag that belongs to a call', () => {
    const { steps } = recorded();
    const inside = steps[3];
    if (inside?.active === undefined) throw new Error('expected a call');
    inside.active.marks.tags.marked = [{ target: 'a', at: 0, tag: 'marked' }];
    expect(scopeProblems(steps)).toContain('step 3: a call has its own tags');
  });

  test("scopeProblems reports a call mark the step's marks don't show", () => {
    const { steps } = recorded();
    const inside = steps[3];
    if (inside === undefined) throw new Error('expected a step');
    inside.marks.vars = {};
    expect(scopeProblems(steps)).toContain(
      "step 3: vars depth of the call isn't shown",
    );
  });

  test("callerProblems reports a return where the caller's marks changed", () => {
    const { steps } = recorded();
    const back = steps[5];
    if (back?.active === undefined) throw new Error('expected a call');
    back.active.marks.vars.local = 6;
    expect(callerProblems(steps)).toEqual([
      "step 5: the caller's marks aren't as they were at step 3",
    ]);
  });

  test('callerProblems reports a return on a different line from the call', () => {
    const { steps } = recorded();
    const back = steps[6];
    if (back === undefined) throw new Error('expected a step');
    back.line = 1;
    expect(callerProblems(steps)).toEqual([
      "step 6: the return isn't on the call line of step 1",
    ]);
  });

  test('pausedFrameProblems reports a paused frame that names the wrong step', () => {
    const { steps } = recorded();
    const inner = steps[4];
    const frame = inner?.frames[0];
    if (frame === undefined) throw new Error('expected a paused frame');
    frame.step = 0;
    expect(pausedFrameProblems(steps)).toEqual([
      "step 4: a paused frame names a step that isn't on its line",
    ]);
  });

  test('pausedFrameProblems reports a call that has no global frame beneath it', () => {
    const { steps } = recorded();
    const inner = steps[4];
    if (inner === undefined) throw new Error('expected a step');
    inner.frames.shift();
    expect(pausedFrameProblems(steps)).toContain(
      "step 4: the global code isn't the outermost paused frame, and only it",
    );
  });

  test('lastStepProblems reports a last step that is still inside a call', () => {
    const { steps } = recorded();
    const last = steps[steps.length - 1];
    const inner = steps[3];
    if (last === undefined || inner?.active === undefined)
      throw new Error('expected steps');
    last.active = inner.active;
    expect(lastStepProblems(steps)).toEqual([
      'the last step is still inside a call',
    ]);
  });
});
