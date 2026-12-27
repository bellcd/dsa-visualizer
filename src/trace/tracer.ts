import { TraceLimitExceeded } from './errors.js';
import { MarkSet, visibleMarks } from './marks.js';
import {
  applyOperation,
  arrayIn,
  sign,
  slotProblem,
  statKey,
  unknownArrayMessage,
} from './operations.js';
import type {
  Call,
  Item,
  Operation,
  PausedFrame,
  State,
  Step,
  Structure,
  VarValue,
} from './types.js';

export const MAX_STEPS = 10_000;

type ArrayStructure = Extract<Structure, { kind: 'array' }>;

type ArrayPort = {
  items(): readonly Item[];
  record(operation: Operation): void;
};

// NOTE: Mulberry32 is deterministic, so a seed reproduces a trace.
export function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class ArrayHandle {
  readonly #port: ArrayPort;
  readonly #name: string;

  constructor(port: ArrayPort, name: string) {
    this.#port = port;
    this.#name = name;
  }

  get length(): number {
    return this.#port.items().length;
  }

  get(i: number): number {
    const items = this.#port.items();
    const problem = slotProblem(items.length, i, this.#name);
    if (problem !== undefined) throw new RangeError(problem);
    return items[i].value;
  }

  compare(i: number, j: number): -1 | 0 | 1 {
    const result = sign(this.get(i) - this.get(j));
    this.#port.record({ op: 'compare', target: this.#name, i, j, result });
    return result;
  }

  compareValue(i: number, value: number): -1 | 0 | 1 {
    const result = sign(this.get(i) - value);
    this.#port.record({
      op: 'compareValue',
      target: this.#name,
      i,
      value,
      result,
    });
    return result;
  }

  swap(i: number, j: number): void {
    this.#port.record({ op: 'swap', target: this.#name, i, j });
  }

  set(i: number, value: number): void {
    const prev = this.get(i);
    this.#port.record({ op: 'set', target: this.#name, i, value, prev });
  }

  values(): number[] {
    return this.#port.items().map((item) => item.value);
  }
}

export type ArrayTracer = Pick<
  Tracer,
  | 'rng'
  | 'array'
  | 'pointer'
  | 'index'
  | 'range'
  | 'clearRange'
  | 'tag'
  | 'untag'
  | 'setVar'
  | 'setGlobalVar'
  | 'call'
  | 'line'
  | 'note'
  | 'step'
  | 'enter'
  | 'exit'
>;

type CallSpec = {
  name: string;
  /** `indexOf` names the array an argument is an index into, so it gets a pointer too. */
  args: Array<{ name: string; value: number; indexOf?: string }>;
  callLine: number;
  headerLine: number;
};

type OpenCall = { call: Call; marks: MarkSet };

export class Tracer {
  readonly rng: () => number;
  #state: State = {};
  readonly #steps: Step[] = [];
  readonly #stats = { compares: 0, swaps: 0, sets: 0 };
  readonly #globals = new MarkSet(
    (target) => arrayIn(this.#state, target)?.items.length,
  );
  readonly #openCalls: OpenCall[] = [];
  readonly #pausedFrames: PausedFrame[] = [];
  #line: number | undefined;
  #note: string | undefined;
  #depth = 0;
  #nextId = 0;

  constructor(initial: Record<string, number[]>, seed: number | undefined) {
    this.rng = seededRng(seed ?? 0);
    for (const [name, values] of Object.entries(initial)) {
      this.#state[name] = {
        kind: 'array',
        items: values.map((value) => ({ id: this.#freshId(), value })),
      };
    }
    this.#push({ op: 'init' }, this.#state, false);
  }

  #freshId = (): number => this.#nextId++;

  #arrayOf(name: string): ArrayStructure {
    const structure = arrayIn(this.#state, name);
    if (structure === undefined) {
      throw new Error(unknownArrayMessage(name));
    }
    return structure;
  }

  array(name: string): ArrayHandle {
    this.#arrayOf(name);
    return new ArrayHandle(
      {
        items: () => this.#arrayOf(name).items,
        record: (operation) => this.#record(operation),
      },
      name,
    );
  }

  #record(operation: Operation): void {
    const applied = applyOperation(this.#state, operation, this.#freshId);
    if (!applied.ok) throw new RangeError(applied.problem);
    const key = statKey(operation);
    if (key !== undefined) this.#stats[key]++;
    this.#push(operation, applied.state, true);
  }

  #push(operation: Operation, state: State, reserveDone: boolean): void {
    this.#state = state;
    const room = reserveDone ? MAX_STEPS - 1 : MAX_STEPS;
    if (this.#steps.length >= room) throw new TraceLimitExceeded(MAX_STEPS);
    const open = this.#innermostCall();
    const local = open?.marks.snapshot();
    const step: Step = {
      operation,
      state: structuredClone(this.#state),
      marks: visibleMarks(this.#globals.snapshot(), local),
      frames: structuredClone(this.#pausedFrames),
    };
    if (open !== undefined && local !== undefined) {
      step.active = { call: structuredClone(open.call), marks: local };
    }
    if (this.#line !== undefined) step.line = this.#line;
    if (this.#note !== undefined) step.note = this.#note;
    if (this.#depth > 0) step.depth = this.#depth;
    this.#note = undefined;
    this.#steps.push(step);
  }

  #innermostCall(): OpenCall | undefined {
    return this.#openCalls[this.#openCalls.length - 1];
  }

  #scope(): MarkSet {
    return this.#innermostCall()?.marks ?? this.#globals;
  }

  pointer(name: string, target: string, at: number | string | null): void {
    this.#scope().pointer(name, target, at);
  }

  index(name: string, target: string, at: number): void {
    this.#scope().pointer(name, target, at);
    this.#scope().setVar(name, at);
  }

  range(name: string, target: string, from: number, to: number): void {
    this.#scope().range(name, target, from, to);
  }

  clearRange(name: string): void {
    this.#scope().clearRange(name);
  }

  tag(target: string, at: number | string, tag: string): void {
    this.#globals.tag(target, at, tag);
  }

  untag(target: string, at: number | string, tag: string): void {
    this.#globals.untag(target, at, tag);
  }

  setVar(name: string, value: VarValue): void {
    this.#scope().setVar(name, value);
  }

  setGlobalVar(name: string, value: VarValue): void {
    this.#globals.setVar(name, value);
  }

  call<R>(spec: CallSpec, body: () => R): R {
    const { name, args, callLine, headerLine } = spec;
    this.#line = callLine;
    this.step();
    const caller = this.#innermostCall();
    if (caller !== undefined) {
      this.#pausedFrames.push({
        call: caller.call,
        line: callLine,
        step: this.#steps.length - 1,
      });
    }
    const marks = new MarkSet(
      (target) => arrayIn(this.#state, target)?.items.length,
    );
    for (const arg of args) {
      marks.setVar(arg.name, arg.value);
      if (arg.indexOf !== undefined)
        marks.pointer(arg.name, arg.indexOf, arg.value);
    }
    this.#openCalls.push({
      call: {
        name,
        args: Object.fromEntries(args.map((arg) => [arg.name, arg.value])),
      },
      marks,
    });
    this.#line = headerLine;
    this.step();
    const result = body();
    this.#openCalls.pop();
    if (caller !== undefined) this.#pausedFrames.pop();
    this.#line = callLine;
    this.step();
    return result;
  }

  line(index: number): void {
    this.#line = index;
  }

  note(text: string): void {
    this.#note = text;
  }

  step(): void {
    this.#push({ op: 'mark' }, this.#state, true);
  }

  enter(): void {
    this.#depth++;
  }

  exit(): void {
    if (this.#depth === 0) throw new Error('exit() without a matching enter()');
    this.#depth--;
  }

  finish(): { steps: Step[]; stats: Record<string, number> } {
    this.#push({ op: 'done' }, this.#state, false);
    return { steps: this.#steps, stats: { ...this.#stats } };
  }
}
