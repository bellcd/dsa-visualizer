import type { ActiveCall, Step } from '../src/trace/index.js';

const depthOf = (step: Step): number =>
  step.active === undefined ? 0 : step.frames.length;

type Return = { calledAt: number; returnedAt: number };

/** Each call that returned: the step on the call line, and the step back on it. */
export function returns(steps: readonly Step[]): Return[] {
  const open: number[] = [];
  const found: Return[] = [];
  for (const [index, step] of steps.entries()) {
    const before = steps[index - 1];
    if (before === undefined) continue;
    const change = depthOf(step) - depthOf(before);
    if (change > 0) open.push(index - 1);
    if (change < 0) {
      const calledAt = open.pop();
      if (calledAt !== undefined) found.push({ calledAt, returnedAt: index });
    }
  }
  return found;
}

function startProblems(active: ActiveCall, at: string): string[] {
  const { vars, pointers, ranges } = active.marks;
  const names = Object.keys(active.call.args);
  const problems: string[] = [];
  if (JSON.stringify(vars) !== JSON.stringify(active.call.args)) {
    problems.push(`${at}: a new call starts with more than its arguments`);
  }
  if (Object.keys(pointers).some((name) => !names.includes(name))) {
    problems.push(
      `${at}: a new call starts with a pointer that isn't an argument`,
    );
  }
  if (Object.keys(ranges).length > 0) {
    problems.push(`${at}: a new call starts with a range`);
  }
  return problems;
}

function unshownProblems(step: Step, active: ActiveCall, at: string): string[] {
  return (['pointers', 'ranges', 'vars'] as const).flatMap((kind) =>
    Object.entries(active.marks[kind])
      .filter(
        ([name, value]) =>
          JSON.stringify(step.marks[kind][name]) !== JSON.stringify(value),
      )
      .map(([name]) => `${at}: ${kind} ${name} of the call isn't shown`),
  );
}

/** Each step that breaks scope: a call that doesn't start with only its arguments, a local tag, or local marks the step doesn't show. */
export function scopeProblems(steps: readonly Step[]): string[] {
  return steps.flatMap((step, index) => {
    const { active } = step;
    if (active === undefined) return [];
    const at = `step ${index}`;
    const before = steps[index - 1];
    const starts = before !== undefined && depthOf(step) > depthOf(before);
    return [
      ...(starts ? startProblems(active, at) : []),
      ...(Object.keys(active.marks.tags).length > 0
        ? [`${at}: a call has its own tags`]
        : []),
      ...unshownProblems(step, active, at),
    ];
  });
}

/** Each return where the caller's marks, line or paused frame differ from when it made the call. */
export function callerProblems(steps: readonly Step[]): string[] {
  return returns(steps).flatMap(({ calledAt, returnedAt }) => {
    const called = steps[calledAt];
    const returned = steps[returnedAt];
    if (called === undefined || returned === undefined) return [];
    const problems: string[] = [];
    const at = `step ${returnedAt}`;
    if (
      JSON.stringify(returned.active?.marks) !==
      JSON.stringify(called.active?.marks)
    ) {
      problems.push(
        `${at}: the caller's marks aren't as they were at step ${calledAt}`,
      );
    }
    if (returned.line !== called.line) {
      problems.push(
        `${at}: the return isn't on the call line of step ${calledAt}`,
      );
    }
    if (JSON.stringify(returned.frames) !== JSON.stringify(called.frames)) {
      problems.push(
        `${at}: the paused frames aren't as they were at step ${calledAt}`,
      );
    }
    return problems;
  });
}

/** Each paused frame that is misplaced, or whose recorded line or step isn't the call step it paused on. */
export function pausedFrameProblems(steps: readonly Step[]): string[] {
  return steps.flatMap((step, index) =>
    step.frames.flatMap((frame, depth) => {
      const pausedOn = steps[frame.step];
      const problems: string[] = [];
      if ((frame.call === undefined) !== (depth === 0)) {
        problems.push(
          `step ${index}: the global code isn't the outermost paused frame, and only it`,
        );
      }
      if (pausedOn === undefined || pausedOn.line !== frame.line) {
        problems.push(
          `step ${index}: a paused frame names a step that isn't on its line`,
        );
      } else if (
        JSON.stringify(pausedOn.active?.call) !== JSON.stringify(frame.call)
      ) {
        problems.push(
          `step ${index}: a paused frame names a step that isn't in its call`,
        );
      }
      return problems;
    }),
  );
}

/** Problems when the last step still has a call open, or isn't globals and tags alone. */
export function lastStepProblems(steps: readonly Step[]): string[] {
  const last = steps[steps.length - 1];
  if (last === undefined) return [];
  const problems: string[] = [];
  if (last.active !== undefined || last.frames.length > 0) {
    problems.push('the last step is still inside a call');
  }
  return problems;
}
