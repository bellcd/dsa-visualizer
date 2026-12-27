import type { Step } from '../src/trace/index.js';

export function changedFinalMarks(steps: readonly Step[]): string[] {
  const last = steps[steps.length - 1];
  const previous = steps[steps.length - 2];
  if (last === undefined || previous === undefined) return [];
  const marksAfterByKind = new Map(Object.entries(last.marks));
  return Object.entries(previous.marks).flatMap(([kind, marksBefore]) => {
    const marksAfter = marksAfterByKind.get(kind);
    if (marksAfter === undefined) {
      throw new Error(`No ${kind} marks on the last step`);
    }
    return [
      ...new Set([...Object.keys(marksBefore), ...Object.keys(marksAfter)]),
    ]
      .filter(
        (name) =>
          JSON.stringify(marksBefore[name]) !==
          JSON.stringify(marksAfter[name]),
      )
      .map(
        (name) =>
          `${kind} ${name} ${name in marksAfter ? 'changed' : 'cleared'} on the last step`,
      );
  });
}
