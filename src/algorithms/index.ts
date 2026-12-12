import type { AlgorithmDef } from '../trace/index.js';
import { demoSwapDef } from './fixtures/demo-swap.js';
import { insertionSortSwapsDef } from './insertion-sort-swaps.js';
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
    defs: [reverseInPlaceDef, insertionSortSwapsDef],
  },
  { name: 'Fixtures', hidden: true, defs: [demoSwapDef] },
];

export function showFixtures(search: string): boolean {
  return new URLSearchParams(search).has('fixtures');
}

export function menuGroups(search: string): readonly AlgorithmGroup[] {
  const fixtures = showFixtures(search);
  return registry.filter((group) => fixtures || !group.hidden);
}
