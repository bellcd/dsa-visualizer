export type Item = { id: number; value: number };

export type Structure =
  | { kind: 'array'; items: Item[] }
  // NOTE: Only `array` is implemented; the other kinds are declared for later versions.
  | {
      kind: 'graph';
      directed: boolean;
      nodes: Array<{ id: string; label?: string }>;
      edges: Array<{ id: string; from: string; to: string; weight?: number }>;
    }
  | {
      kind: 'tree';
      root: string | null;
      nodes: Array<{
        id: string;
        value: number;
        left?: string;
        right?: string;
      }>;
    }
  | {
      kind: 'table';
      rows: Array<{ key: string; value: number | string | null }>;
    };

export type VarValue = number | string | boolean | null;

export type Marks = {
  pointers: Record<string, { target: string; at: number | string }>;
  ranges: Record<string, { target: string; from: number; to: number }>;
  tags: Record<
    string,
    Array<{ target: string; at: number | string; tag: string }>
  >;
  vars: Record<string, VarValue>;
};

export type Operation =
  | { op: 'init' }
  | { op: 'compare'; target: string; i: number; j: number; result: -1 | 0 | 1 }
  | {
      op: 'compareValue';
      target: string;
      i: number;
      value: number;
      result: -1 | 0 | 1;
    }
  | { op: 'swap'; target: string; i: number; j: number }
  | { op: 'set'; target: string; i: number; value: number; prev: number }
  | { op: 'mark' }
  | { op: 'done' };

export type State = Record<string, Structure>;

export type Call = { name: string; args: Record<string, VarValue> };

/** A caller waiting for a call to return: the call it was running (absent for the global code), the line it paused on, and the step it paused on. */
export type PausedFrame = { call?: Call; line: number; step: number };

/** The call a step is running: its own marks, which sit over the globals in the step's `marks`. */
export type ActiveCall = { call: Call; marks: Marks };

export type Step = {
  operation: Operation;
  state: State;
  marks: Marks;
  line?: number;
  note?: string;
  depth?: number;
  /** The callers waiting for the active call to return, outermost first. While a call is active, the global code is the first. */
  frames: PausedFrame[];
  /** Absent while the global code runs, including after the outermost call returns. */
  active?: ActiveCall;
};

export type Trace<R = unknown> = {
  version: 1;
  algorithm: { id: string; name: string; pseudocode: string[] };
  input: Record<string, unknown>;
  seed?: number;
  steps: Step[];
  result: R;
  stats: Record<string, number>;
};
