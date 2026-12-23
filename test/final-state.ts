import type { Step } from '../src/trace/index.js';

/** Each mark the last step clears or changes compared with the step before it. */
export function changedFinalMarks(steps: readonly Step[]): string[] {
  const last = steps[steps.length - 1];
  const previous = steps[steps.length - 2];
  if (last === undefined || previous === undefined) return [];
  const kinds: Array<Record<string, Record<string, unknown>>> = [
    previous.marks,
    last.marks,
  ];
  const [before, after] = kinds;
  return Object.entries(before ?? {}).flatMap(([kind, marksBefore]) => {
    const marksAfter = after?.[kind] ?? {};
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
