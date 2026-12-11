import type { Item, Operation, State, Structure, Trace } from './types.js';

type ArrayStructure = Extract<Structure, { kind: 'array' }>;

type Applied = { ok: true; state: State } | { ok: false; problem: string };

type StatKey = 'compares' | 'swaps' | 'sets';

export type SlotTouch = { index: number; kind: 'compare' | 'swap' | 'set' };

function unreachable(operation: never): never {
  throw new Error(`Unhandled operation ${JSON.stringify(operation)}`);
}

export function sign(n: number): -1 | 0 | 1 {
  if (n < 0) return -1;
  if (n > 0) return 1;
  return 0;
}

export function arrayIn(
  state: State,
  target: string,
): ArrayStructure | undefined {
  const structure = state[target];
  return structure?.kind === 'array' ? structure : undefined;
}

export function unknownArrayMessage(target: string): string {
  return `Unknown array structure '${target}'`;
}

function indexMessage(length: number, i: number, target: string): string {
  return `Index ${i} is out of bounds for '${target}' (length ${length})`;
}

export function slotProblem(
  length: number,
  i: number,
  target: string,
): string | undefined {
  if (Number.isInteger(i) && i >= 0 && i < length) return undefined;
  return indexMessage(length, i, target);
}

export function statKey(operation: Operation): StatKey | undefined {
  switch (operation.op) {
    case 'compare':
    case 'compareValue':
      return 'compares';
    case 'swap':
      return 'swaps';
    case 'set':
      return 'sets';
    case 'init':
    case 'mark':
    case 'done':
      return undefined;
    default:
      return unreachable(operation);
  }
}

export function slotsTouched(operation: Operation, name: string): SlotTouch[] {
  switch (operation.op) {
    case 'compare':
      if (operation.target !== name) return [];
      return [
        { index: operation.i, kind: 'compare' },
        { index: operation.j, kind: 'compare' },
      ];
    case 'compareValue':
      if (operation.target !== name) return [];
      return [{ index: operation.i, kind: 'compare' }];
    case 'swap':
      if (operation.target !== name) return [];
      return [
        { index: operation.i, kind: 'swap' },
        { index: operation.j, kind: 'swap' },
      ];
    case 'set':
      if (operation.target !== name) return [];
      return [{ index: operation.i, kind: 'set' }];
    case 'init':
    case 'mark':
    case 'done':
      return [];
    default:
      return unreachable(operation);
  }
}

const statsThroughByTrace = new WeakMap<Trace, Array<Record<string, number>>>();

function computeStatsThrough(trace: Trace): Array<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const name of Object.keys(trace.stats)) counts[name] = 0;
  return trace.steps.map((step) => {
    const key = statKey(step.operation);
    if (key !== undefined && key in counts) {
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return { ...counts };
  });
}

export function statsAfterStep(
  trace: Trace,
  stepIndex: number,
): Record<string, number> {
  let through = statsThroughByTrace.get(trace);
  if (through === undefined) {
    through = computeStatsThrough(trace);
    statsThroughByTrace.set(trace, through);
  }
  const stats = through[stepIndex];
  if (stats === undefined) {
    throw new RangeError(`Step ${stepIndex} is out of range`);
  }
  return { ...stats };
}

type Context = {
  state: State;
  items: Item[];
  slot: (i: number) => Item | undefined;
  outOfBounds: (i: number) => Applied;
  withItems: (next: Item[]) => Applied;
};

function applyCompare(
  operation: Extract<Operation, { op: 'compare' | 'compareValue' }>,
  first: Item,
  context: Pick<Context, 'state' | 'slot' | 'outOfBounds'>,
): Applied {
  const { state, slot, outOfBounds } = context;
  let other: { value: number };
  if (operation.op === 'compare') {
    const second = slot(operation.j);
    if (second === undefined) return outOfBounds(operation.j);
    other = second;
  } else {
    other = { value: operation.value };
  }
  if (sign(first.value - other.value) !== operation.result) {
    return {
      ok: false,
      problem: `${operation.op} result ${operation.result} is wrong`,
    };
  }
  return { ok: true, state };
}

function applySwap(
  operation: Extract<Operation, { op: 'swap' }>,
  first: Item,
  context: Pick<Context, 'items' | 'slot' | 'outOfBounds' | 'withItems'>,
): Applied {
  const { items, slot, outOfBounds, withItems } = context;
  const second = slot(operation.j);
  if (second === undefined) return outOfBounds(operation.j);
  const next = [...items];
  next[operation.i] = second;
  next[operation.j] = first;
  return withItems(next);
}

function applySet(
  operation: Extract<Operation, { op: 'set' }>,
  first: Item,
  context: Pick<Context, 'items' | 'withItems'>,
  freshId: () => number,
): Applied {
  const { items, withItems } = context;
  if (first.value !== operation.prev) {
    return {
      ok: false,
      problem: `set prev ${operation.prev} but slot held ${first.value}`,
    };
  }
  const next = [...items];
  next[operation.i] = { id: freshId(), value: operation.value };
  return withItems(next);
}

export function applyOperation(
  state: State,
  operation: Operation,
  freshId: () => number,
): Applied {
  if (
    operation.op === 'init' ||
    operation.op === 'mark' ||
    operation.op === 'done'
  ) {
    return { ok: true, state };
  }
  const { target } = operation;
  const array = arrayIn(state, target);
  if (array === undefined) {
    return { ok: false, problem: unknownArrayMessage(target) };
  }
  const items = array.items;
  const slot = (i: number): Item | undefined =>
    Number.isInteger(i) ? items[i] : undefined;
  const context: Context = {
    state,
    items,
    slot,
    outOfBounds: (i) => ({
      ok: false,
      problem: indexMessage(items.length, i, target),
    }),
    withItems: (next) => ({
      ok: true,
      state: { ...state, [target]: { kind: 'array', items: next } },
    }),
  };

  const first = slot(operation.i);
  if (first === undefined) return context.outOfBounds(operation.i);

  if (operation.op === 'compare' || operation.op === 'compareValue') {
    return applyCompare(operation, first, context);
  }
  if (operation.op === 'swap') return applySwap(operation, first, context);
  return applySet(operation, first, context, freshId);
}
