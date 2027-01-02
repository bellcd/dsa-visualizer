# Trace format, v1

What an algorithm records as it runs, and what the renderer plays back. Decided 2026-11-22.

## Decided

| Question | Decision |
|---|---|
| What a step holds | The **operation** (what just happened) **plus a full snapshot** of the state after it, plus marks and a note. The renderer is stateless: `render(trace, i)`. |
| How algorithms produce it | A **tracer helper**. Algorithms call `t.compare`, `t.swap` and so on, and the tracer records the operation and snapshot. Algorithms never build step objects by hand. |
| Who writes algorithms | **Agents write them all**, from specs a person writes. |
| Stack | **TypeScript everywhere.** Traces are generated live in the browser, so users can type their own input. Vitest for unit tests, fast-check for property tests, Stryker for mutation tests, Playwright for screenshots. |

## Defaults I chose (overrule any of them)

1. **A snapshot holds several named structures, starting in v1.** `state` is a map from a name to a structure, such as `{ a: array, buf: array }`. Every operation names its `target`. Sorting an array uses only `a`. Merge sort, counting sort, heap sort (array plus a tree view) and Dijkstra (a graph, a queue and a distance table) need more than one structure. Adding this later would break every trace.
2. **Items have stable ids.** An array item is `{ id, value }`, not a bare value. That lets the renderer animate a swap even when values repeat (FLIP between snapshots).
3. **Marks attach to the next operation.** Setting a pointer, range, tag, variable, note or pseudocode line doesn't create a step of its own. These changes wait and are folded into the next recorded operation. `t.step()` flushes them explicitly, for a "look at this" step that changes nothing else.
4. **Reads aren't recorded.** `t.get(i)` is silent, because reads are noise in playback. Comparisons are operations, because they are what the lesson is about.
5. **Every algorithm has numbered pseudocode lines,** and each step can point at one (`line`). The renderer highlights that line. Quiz mode can later ask "what's the next line?" A branch's code goes on its own line under its condition, never on the same line: write `else` and then `hi = mid - 1` indented below it, not `else hi = mid - 1`, `if x: y` or `if x then y`. Many readers find the one-line forms hard to follow. The contract checks this.
6. **Algorithms are deterministic.** A randomized algorithm takes `t.rng`, which is seeded from the trace's `seed`.
7. **A trace is capped at 10,000 steps.** Past that, the tracer throws `TraceLimitExceeded`. The input declaration caps arrays at 64 items by default (see Algorithm input), and the UI caps graphs at 30 nodes.
8. **A trace is plain JSON:** no `Map`, no `undefined`, no functions. A test round-trips every trace through `JSON.stringify` and `JSON.parse`.
9. **One pseudocode line per step.** Every line the algorithm runs gets its own step, pointing at that line, so one press of Forward shows one thing happening. A loop check is a step even when it changes nothing, and a line that only moves marks is a step through `t.step()`. Never let a mark change fold into the next line's operation. Reverse in place is the model: check, swap, move the pointers, check again.
10. **The last step keeps the final state.** Pointers, ranges and vars stay as they were when the algorithm stopped, and the last step points at the line that stopped it, such as the loop check that failed. Don't clear marks before returning. The contract checks this.
11. **Every variable is live in `vars`.** The Variables panel is a trace of the algorithm's variables, so `vars` holds each one with its value at that step: `n`, each input the pseudocode names (such as `target`), and every variable the pseudocode assigns or loops over (`lo`, `hi`, `mid`, `i`). A variable appears from the step whose line sets it, and changes on the step whose line changes it, including one that also has a pointer. The contract checks that each step shows the variables its line sets, plus `n` and the inputs.
12. **Every index variable is a pointer too.** A variable that holds an index into an array, such as binary search's `lo`, `hi` and `mid`, is drawn under the array as a pointer with the same name, at the same value, on every step it's in `vars`. An algorithm sets one through `t.index(name, target, at)`, which sets the variable and the pointer together. A variable and its pointer keep their value until a line changes them. Each pointer keeps one colour for the whole trace. The contract works out which variables are indices from the pseudocode: one used inside `a[…]`, or set from `n` or from another index (`lo = mid + 1`, `for i from 0 to n-1`). A value read out of the array, like `cur = a[i]`, isn't one.
13. **A `sorted` range comes with an `unsorted` one.** An algorithm that shows a range named `sorted` also shows one named `unsorted` on the same structure, and the two change on the same step. They never overlap, and together they cover the whole array on every step. When the sorted part is the whole array, the unsorted range is empty (`from` equals `to`). The contract checks this.

## Shape

```ts
type Trace = {
  version: 1;
  algorithm: { id: string; name: string; pseudocode: string[] };
  input: Record<string, unknown>;          // e.g. { values: [5, 1, 4] }
  seed?: number;
  steps: Step[];                            // steps[0] is the 'init' operation
  result: unknown;                          // e.g. the sorted array, or a found index (or -1)
  stats: Record<string, number>;            // e.g. { compares: 10, swaps: 4 }
};

type Step = {
  operation: Operation;
  state: Record<string, Structure>;         // full snapshot after the operation
  marks: Marks;                             // full marks after the operation (not a diff): the active call's marks over the globals
  line?: number;                            // index into pseudocode
  note?: string;                            // e.g. "9 > 4, swap"
  depth?: number;                           // recursion depth, for merge sort and quicksort
  frames: PausedFrame[];                    // the global code, then the callers waiting for the active call, outermost first; empty in global code
  active?: { call: Call; marks: Marks };    // the call this step runs in; absent in global code
};

type Call = { name: string; args: Record<string, VarValue> };
type PausedFrame = { call?: Call; line: number; step: number };  // no call: the global code

type Structure =
  | { kind: 'array'; items: { id: number; value: number }[] }
  // v2+, sketched so v1 doesn't paint us into a corner:
  | { kind: 'graph'; directed: boolean; nodes: { id: string; label?: string }[];
      edges: { id: string; from: string; to: string; weight?: number }[] }
  | { kind: 'tree'; root: string | null; nodes: { id: string; value: number; left?: string; right?: string }[] }
  | { kind: 'table'; rows: { key: string; value: number | string | null }[] };  // e.g. distances

type Marks = {
  pointers: Record<string, { target: string; at: number | string }>;   // i, j, lo, hi, pivot
  ranges:   Record<string, { target: string; from: number; to: number }>; // [from, to), e.g. sorted suffix
  tags:     Record<string, { target: string; at: number | string; tag: string }[]>; // e.g. visited
  vars:     Record<string, number | string | boolean | null>;        // e.g. key, pivotValue, best
};
```

A pointer may sit one slot outside its array: `t.pointer(name, target, at)` accepts `-1` and `n` for an array of length `n`, and throws for anything further out. An empty array allows `-1` and `0`. Use it when a loop stops because its index ran off the array, such as linear search reaching `i = n`. The page draws that pointer in a slot just outside the array, marked out of bounds. Operations, tags and ranges stay strict: a swap or compare at `-1` or `n` is still an error.

### Array operations (v1)

| op | fields | meaning |
|---|---|---|
| `init` | n/a | Initial state. Always `steps[0]`. |
| `compare` | `target, i, j, result` (-1, 0 or 1) | Compares two items. |
| `compareValue` | `target, i, value, result` | Compares an item with a held value (a pivot, a key, a search target). |
| `swap` | `target, i, j` | Swaps two items. |
| `set` | `target, i, value, prev` | Writes a value. The slot gets a new id. Copying an item with its id comes with the multi-structure tickets. |
| `mark` | n/a | Marks or a note changed on their own (`t.step()`). |
| `done` | n/a | The final step. |

Graph, tree and table operations (`visit`, `relax`, `enqueue`, `insert` and so on) arrive with the first M ticket that needs them.

## Tracer API (array)

```ts
function bubbleSort(t: ArrayTracer) {
  const a = t.array('a');
  for (let end = a.length; end > 1; end--) {
    t.range('sorted', 'a', end, a.length);
    t.range('unsorted', 'a', 0, end);
    for (let i = 0; i + 1 < end; i++) {
      t.pointer('i', 'a', i); t.line(2);
      if (a.compare(i, i + 1) > 0) { t.line(3); a.swap(i, i + 1); }
    }
  }
  return a.values();
}

export const bubbleSortDef: AlgorithmDef<{ values: number[] }> = {
  id: 'bubble-sort',
  name: 'Bubble sort',
  pseudocode: ['for end from n down to 2', '  for i from 0 to end-2', '    if a[i] > a[i+1]', '      swap a[i], a[i+1]'],
  input: [{ name: 'values', kind: 'numberArray' }],   // setup is derived: { a: values }
  run: bubbleSort,                        // run returns the result
};
```

`ArrayTracer` gives you `array(name)`. That returns `length`, `get(i)`, `compare(i, j)`, `compareValue(i, v)`, `swap(i, j)`, `set(i, v)` and `values()`. The tracer itself has `pointer`, `index`, `range`, `tag`, `untag`, `setVar`, `setGlobalVar`, `call`, `line`, `note`, `step`, `rng` and `depth` (with `enter()` and `exit()`). Passing `null` to `pointer` or `range` clears the mark. `index(name, target, at)` sets the variable `name` and a pointer `name` to `at` (off-end positions allowed, as for `pointer`), and has no way to clear either. Use it for every index variable. `pointer` doesn't set a variable, for a pointer that follows an item rather than holding an index variable. A variable and its pointer keep their value until a line changes them.

Pass an `AlgorithmDef` to `trace(def, input, seed?)` to get a `Trace`. A registry lists all the defs. The UI builds its algorithm menu from the registry.

## Calls and frames

A recursive algorithm's calls behave like stack frames, and the tracer handles entering and leaving them. An algorithm never saves or restores marks itself.

**Scope.** Arrays, tags, inputs and anything the pseudocode sets outside a function are **global**: visible in every call. Pointers, ranges and variables set inside a call belong to that call. Outside any function they are global too. `t.setVar`, `t.pointer`, `t.range`, `t.index` and `t.clearRange` act on the active call. `t.setGlobalVar` sets a global variable from inside a call, such as a count of results. Tags are always global.

**Entering a call.** `t.call({ name, args, callLine, headerLine }, body)` records, in order:

1. A step on the call line, showing the caller's state.
2. A step on the function's header line, showing the new call's arguments. The call starts with only its arguments as variables. An argument with `indexOf` is an index into that array, so it gets a pointer of the same name.
3. The call's own steps, from `body`.
4. A step back on the call line, once `body` returns. The call's marks are gone and the caller's are exactly as they were at step 1. Globals keep any change the call made.

**What a step holds.** `marks` is what the workbench draws: the active call's marks over the globals. `active` holds the call (`name` and `args`) and its own marks alone, and is absent while global code runs. While a call is active, `frames` lists the global code as the outermost paused frame, then the callers waiting for the active call, outermost first. Each paused frame records its `call` (absent for the global code), the `line` it paused on and the `step` index it paused on. So a call made from global code has one paused frame, the global code. After the outermost call returns, the last step has no `active` and no frames, so it shows only globals and tags.

**The contract checks** that a new call's marks are only its arguments, that a call has no tags of its own, that a call's marks show in the step's `marks`, that each paused frame names a step on its line in its call (or in global code, when it has no call), that the caller's marks, line and frames on a return equal those on the call step, and that the last step is inside no call.

**Not built yet.** These rules are decided, and no tracer code carries them:

- **Return values.** A value a call returns is shown on the step back on the call line. When a variable is set from the call (`x = f(…)`), that variable changes on that step, and not before.
- **Arrays local to a call.** An array a call makes is part of that call: it exists from the call's header step, shows in the state only while the call is active or paused, and is gone on the step back on the call line. Arrays are global for now.

## Algorithm input

Decided 2026-12-10. An Algorithm declares its input once, in `input`. One module (`src/trace/input.ts`) derives the form fields, the validation, `setup` for the plain single-array case, and the Test contract's arbitrary.

| Field kind | Declares | Default limits |
|---|---|---|
| `numberArray` | `minItems`, `maxItems`, `min`, `max`, `sorted` | 0 to 64 integers, each -99 to 99, any order |
| `number` | `min`, `max` | an integer from -99 to 99 |
| `choice` | `options` | none: the value must be one of the options |

- **Overrides:** any field can override a limit it names. Pair sum's target, for example, is `{ name: 'target', kind: 'number', min: -198, max: 198 }`.
- **`sorted`:** an array field can require ascending order (duplicates allowed). Validation rejects unsorted input and the arbitrary generates sorted arrays. Binary search and pair sum use this.
- **Choice fields** declare their options. Quicksort's `pivotChoice` uses this.
- **Validation:** `trace()` checks the declaration first and throws an `InputError` that names the field (and the index, for an item), such as `values[1] must be an integer from -99 to 99, got 100`.
- **Extra validation:** an Algorithm may give its own `validate(input)` for rules the declaration can't express. It runs after the declared checks.
- **`setup`:** omit it when the declaration has exactly one `numberArray` field. The derived setup is `{ a: <that array> }`, whatever other fields there are (binary search's target). An Algorithm with two array fields gives its own `setup`.
- **Default input:** an Algorithm may give `defaultInput`, which the form starts with. The Dutch national flag uses it for values from {0, 1, 2} with pivot 1.
- **Readable size:** charts are designed and checked for arrays of up to 24 items (`e2e/chart-layout.spec.ts`). Longer arrays, up to `maxItems`, still run, but on desktop their labels can overlap.
- **Form fields:** `formFields(def.input)` returns every field with its limits filled in, for the input form.
- **Test contract:** `algorithmContract` takes its generated inputs from `inputArbitrary(def)` unless the spec gives its own `arbitrary`. Don't repeat the bounds in the spec.

## Test contract (every algorithm ticket must pass all five)

1. **The result is correct.** fast-check generates inputs (including empty arrays, one item, duplicates, already-sorted and reverse-sorted), and the result is checked against a reference such as `toSorted` or `indexOf`.
2. **The trace is consistent.** This generic test is written once, in the foundation ticket. Applying each operation to the previous snapshot must reproduce the next snapshot. Ids are preserved (a permutation stays a permutation). Every mark points inside the bounds of its structure. The trace round-trips through JSON. `steps[0]` is `init` and the last step is `done`.
3. **Algorithm-specific guarantees hold on every step.** These come from your spec. For bubble sort, at every step the `sorted` range is sorted and holds the largest items.
4. **Counts stay within bounds.** `stats` must not exceed the textbook bound for the input. For bubble sort that's `compares ≤ n(n-1)/2`. Known small inputs are pinned to exact counts with snapshot tests.
5. **The mutation score is at least 80%** on the algorithm file (Stryker, run in CI on the changed files).

The renderer is tested separately: Playwright screenshots at fixed steps of fixed traces, in both light and dark themes.

## What a ticket spec looks like (what you write)

```
Algorithm: Linear search        Size: S
Input: values: number[] (0..64 items, -99..99), target: number
Result: index of the first item equal to target, or -1.
One step means: each compareValue of a[i] against target.
Marks: pointer i (scan), range 'checked' [0, i), var target.
Guarantees: at every step, no item in 'checked' equals target; the array is never modified.
Edge cases: empty, target at index 0, target at the last index, target absent, duplicates (returns the first).
Bounds: compares = result + 1 if found, n if absent (exact).
Complexity: time O(n) worst, O(1) best (target first); space O(1). Terms: n = number of items.
Explanation: one to three short paragraphs on the general idea, in plain words.
Clarifying questions: duplicates (returns the first); none else, since the page already says the rest.
```

Every algorithm definition declares, beyond the spec, all four of the following. The registry test fails a def in a visible group that lacks any, naming the def and the field. Defs in a hidden group are exempt. An empty `clarifyingQuestions` list counts as declared:

- **`edgeCases`:** named inputs the input form offers as buttons, and the contract always runs. Cover what matters for the algorithm: empty, one item, odd and even length always; duplicates, already sorted, reversed, runs at the start, middle or end, valleys and peaks where they change the behavior.
- **`explanation`:** an array of one to three short paragraphs on the general idea of the algorithm and why it works. The page shows it in the Explanation tab, and it never changes with the step. Write it for someone who has never seen the algorithm. Keep out variable names, pseudocode and references to the drawing (no "the red bar", "pointer i"); the pseudocode panel and the notes cover those.
- **`complexity`:** time and space figures in big O, each with a label (such as "Best case" or "Worst case") and a one- or two-sentence reason tied to the pseudocode. Define every symbol a figure uses under `terms`; the contract fails on an undefined one.
- **`clarifyingQuestions`:** a list of `{ question, answer }` pairs on what the algorithm allows, assumes or returns in unclear cases. The page shows them in the "Clarifying questions" tab, beside Input and Complexity, and shows no tab for an empty list. Include a question only when the answer is genuinely unclear, and leave out anything the page already states: if the explanation says the array is sorted, or the pseudocode shows what is returned when nothing is found, don't ask about it again. Questions that often qualify are duplicates, using an element twice, several valid answers, no answer, and whether the input array is changed. Don't pad the list: an algorithm with nothing unclear declares `[]`. Every answer must match what the algorithm does, and an edge case or test covers each one that describes behavior.

## Build order

**Foundation (M, M):**
- **F1:** types, `ArrayTracer`, `trace()`, the registry, the generic consistency test (contract item 2), and the JSON schema check.
- **F2:** an SVG bar renderer with play, pause and step controls, a scrubber, and the pseudocode panel; Playwright screenshot setup.

**The first ~10 S tickets (array only, one structure):**
1. Linear search
2. Binary search
3. Reverse in place
4. Bubble sort
5. Selection sort
6. Insertion sort
7. Two-pointer pair sum (sorted input)
8. Dutch national flag (3-way partition)
9. Kadane's maximum subarray (uses `vars` and `ranges`)
10. Quicksort, Lomuto partition (`depth`, seeded pivot as a variant)

**Next (S/M, multi-structure):** counting sort (`a` plus `count`), merge sort (`a` plus `buf`, recursion), then heap sort (an array plus a tree view of the same items). Graph algorithms (BFS, DFS, Dijkstra) are the first M batch. Each one adds its structure's operations and renderer.

**Later (L):** side-by-side comparison of two traces on the same input, quiz mode (predict the next operation or line), and the HTML-in-Canvas renderer spike behind a feature check.
