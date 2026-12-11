import type { Step, Trace } from '../trace/index.js';
import { statKey } from '../trace/operations.js';

export type TraceFacts = {
  extents: Map<string, [number, number]>;
  tagNames: string[];
  statsThrough: Array<Record<string, number>>;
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

function countStat(counts: Record<string, number>, step: Step) {
  const key = statKey(step.operation);
  if (key !== undefined && key in counts) counts[key] = (counts[key] ?? 0) + 1;
}

function computeFacts(trace: Trace): TraceFacts {
  const extents = new Map<string, [number, number]>();
  const tags = new Set<string>();
  const statsThrough: Array<Record<string, number>> = [];
  const counts: Record<string, number> = {};
  for (const name of Object.keys(trace.stats)) counts[name] = 0;
  for (const step of trace.steps) {
    widenExtents(extents, step);
    collectTags(tags, step);
    countStat(counts, step);
    statsThrough.push({ ...counts });
  }
  return { extents, tagNames: [...tags].sort(), statsThrough };
}

export function traceFacts(trace: Trace): TraceFacts {
  const cached = factsByTrace.get(trace);
  if (cached !== undefined) return cached;
  const facts = computeFacts(trace);
  factsByTrace.set(trace, facts);
  return facts;
}
