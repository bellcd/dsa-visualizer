# dsa-visualizer

## Recording

**Algorithm**:
One visualizable procedure, such as bubble sort or binary search, with its name, pseudocode, input fields and the code that runs it.
_Avoid_: Def, visualization

**Trace**:
The complete record of one algorithm run on one input: every step, the result and the stats.
_Avoid_: Recording, log, history

**Tracer**:
The recorder an algorithm runs against. The algorithm performs operations through it, and the tracer turns each one into a step.
_Avoid_: Recorder, logger

**Step**:
One moment of playback: an operation, the state after it, the marks, and optionally a pseudocode line and a note.
_Avoid_: Frame, tick

**Operation**:
What a step shows the algorithm doing, such as a compare, a swap or a set.
_Avoid_: Event, action, op (outside code)

**State**:
The full contents of every structure after a step's operation.
_Avoid_: Snapshot, frame

**Structure**:
One named thing an algorithm works on, such as the array `a` or a buffer `buf`. A state holds one or more.
_Avoid_: Data, container

**Item**:
One element of an array structure: a value with an id that follows it through swaps, so equal values stay distinguishable.

**Mark**:
Something drawn over the structures to point a part out: a pointer, a range, a tag or a variable.
_Avoid_: Highlight, annotation

**Call**:
One run of a function in an algorithm's pseudocode, such as `permute(1)`. It has a name and arguments, and its own marks.
_Avoid_: Invocation, recursion level

**Frame**:
What a call keeps while it runs: its own pointers, ranges and variables. A paused frame is a caller waiting for a call to return, or the global code while any call is active. It records its call (none for the global code), its line and the step it paused on.
_Avoid_: Stack entry, scope (for the thing itself)

**Active call**:
The call a step runs in. The workbench shows its marks over the globals.

**Global**:
A mark or structure visible in every call: arrays, tags, inputs and anything the pseudocode sets outside a function.
_Avoid_: Shared

**Local**:
A mark that belongs to one call, and is gone when the call returns.

**Explanation**:
The plain-words account of an algorithm's general idea and why it works, shown in the Explanation tab. It stays the same on every step.
_Avoid_: Description, summary, intro

**Note**:
A short explanation attached to a single step, such as "9 > 4, swap". The step sentence shows it, or a sentence made from the operation when the step has none.
_Avoid_: Caption, comment

**Stats**:
Counts of operations over a whole trace, such as compares and swaps.
_Avoid_: Metrics, counters

## Specifying and testing

**Spec**:
The description of one algorithm ticket: input, result, what one step means, marks, guarantees, edge cases and bounds.
_Avoid_: Requirements, brief

**Guarantee**:
A property of one algorithm that holds at every step of every trace, such as "the sorted range holds the largest items". Stricter than a loop invariant, which holds only at the start of each iteration.
_Avoid_: Invariant

**Bound**:
The most operations an algorithm may count for an input, usually the textbook figure, such as at most n(n-1)/2 compares for bubble sort.
_Avoid_: Limit, budget

**Edge case**:
A named input an algorithm declares, such as "Empty" or "Palindrome". The input form offers each one as a button, and the test contract always runs it.

**Clarifying question**:
A question and answer an algorithm declares about a case the page leaves unclear, such as duplicate values or several valid answers. The page shows them in the Clarifying questions tab.
_Avoid_: FAQ

**Test contract**:
The five checks every algorithm passes: correct result, consistent trace, guarantees, bounds, and a mutation score of at least 80%.

**Consistent trace**:
A trace in which applying each operation to the previous state reproduces the next state exactly.

## Playing back

**Registry**:
The ordered list of algorithms the visualizer offers. The menu is built from it.
_Avoid_: Catalog, index

**Renderer**:
The part that draws one step of a trace. It holds no state of its own between steps.
_Avoid_: View, player

**Workbench**:
The page layout that shows the pseudocode, the chart and the variables side by side with the controls always in view, and puts everything else in tabs. On a phone it shows the chart, the current line, the variables and the controls, and the rest sits in tabs. Each part is its own component so another layout can rearrange them.
_Avoid_: Player, dashboard

**Chart**:
The drawing of a step's arrays with their marks. It leaves out the variables, pseudocode and note.

**Step sentence**:
The one sentence under the workbench saying what happened in the step.

**Tab**:
One panel of the strip under the workbench: Explanation, Input, Stats, Clarifying questions or Complexity, plus Pseudocode on a phone.
