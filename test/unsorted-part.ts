import type { Step } from '../src/trace/index.js';

export function sortedWithoutUnsorted(steps: readonly Step[]): string[] {
  return steps.flatMap((step, index) => {
    const { sorted, unsorted } = step.marks.ranges;
    if (sorted === undefined) return [];
    if (unsorted === undefined) {
      return [`step ${index} shows sorted without unsorted`];
    }
    if (unsorted.target !== sorted.target) {
      return [`step ${index} shows unsorted on a different structure`];
    }
    const structure = step.state[sorted.target];
    if (structure?.kind !== 'array') {
      throw new Error(`No array ${sorted.target} at step ${index}`);
    }
    const covered = structure.items.map(
      (_, at) =>
        Number(at >= sorted.from && at < sorted.to) +
        Number(at >= unsorted.from && at < unsorted.to),
    );
    return covered.every((count) => count === 1)
      ? []
      : [
          `step ${index} shows sorted and unsorted overlapping or leaving a gap`,
        ];
  });
}
