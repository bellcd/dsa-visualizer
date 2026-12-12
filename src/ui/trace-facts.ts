import type { Step, Trace } from '../trace/index.js';

export type TraceFacts = {
  extents: Map<string, [number, number]>;
  tagNames: string[];
  rangeNames: string[];
  /** Pointer names in the order they first appear, so each keeps one colour for the whole trace. */
  pointerNames: string[];
};

const factsByTrace = new WeakMap<Trace, TraceFacts>();

function widenExtents(extents: Map<string, [number, number]>, step: Step) {
  for (const [name, structure] of Object.entries(step.state)) {
    if (structure.kind !== 'array') continue;
    let [low, high] = extents.get(name) ?? [0, 0];
    for (const item of structure.items) {
      high = Math.max(high, item.value);
      low = Math.min(low, item.value);
    }
    extents.set(name, [low, high]);
  }
}

function collectTags(tags: Set<string>, step: Step) {
  for (const entries of Object.values(step.marks.tags)) {
    for (const entry of entries) tags.add(entry.tag);
  }
}

function computeFacts(trace: Trace): TraceFacts {
  const extents = new Map<string, [number, number]>();
  const tags = new Set<string>();
  const ranges = new Set<string>();
  const pointers = new Set<string>();
  for (const step of trace.steps) {
    widenExtents(extents, step);
    collectTags(tags, step);
    for (const name of Object.keys(step.marks.ranges)) ranges.add(name);
    for (const name of Object.keys(step.marks.pointers)) pointers.add(name);
  }
  return {
    extents,
    tagNames: [...tags].sort(),
    rangeNames: [...ranges].sort(),
    pointerNames: [...pointers],
  };
}

export function traceFacts(trace: Trace): TraceFacts {
  const cached = factsByTrace.get(trace);
  if (cached !== undefined) return cached;
  const facts = computeFacts(trace);
  factsByTrace.set(trace, facts);
  return facts;
}
