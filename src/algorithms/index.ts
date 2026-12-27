import type { AlgorithmDef } from '../trace/index.js';
import { binarySearchDef } from './binary-search.js';
import { bubbleSortEarlyExitDef } from './bubble-sort-early-exit.js';
import { demoOffEndDef } from './fixtures/demo-off-end.js';
import { demoSwapDef } from './fixtures/demo-swap.js';
import { insertionSortSwapsDef } from './insertion-sort-swaps.js';
import { linearSearchDef } from './linear-search.js';
import { pairSumTwoPointersDef } from './pair-sum-two-pointers.js';
import { permutationsBacktrackingDef } from './permutations-backtracking.js';
import { reverseInPlaceDef } from './reverse-in-place.js';

export type AnyAlgorithmDef = AlgorithmDef<Record<string, unknown>, unknown>;

export type AlgorithmGroup = {
  readonly name: string;
  // NOTE: Hidden groups show in the menu only when `?fixtures` is in the URL.
  readonly hidden: boolean;
  readonly defs: readonly AnyAlgorithmDef[];
};

export const registry: readonly AlgorithmGroup[] = [
  {
    name: 'Algorithms',
    hidden: false,
    defs: [
      reverseInPlaceDef,
      binarySearchDef,
      linearSearchDef,
      bubbleSortEarlyExitDef,
      pairSumTwoPointersDef,
      insertionSortSwapsDef,
      permutationsBacktrackingDef,
    ],
  },
  { name: 'Fixtures', hidden: true, defs: [demoSwapDef, demoOffEndDef] },
];

export function showFixtures(search: string): boolean {
  return new URLSearchParams(search).has('fixtures');
}

export function menuGroups(search: string): readonly AlgorithmGroup[] {
  const fixtures = showFixtures(search);
  return registry.filter((group) => fixtures || !group.hidden);
}
