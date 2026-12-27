// PROTOTYPE for VS-104. Data helpers and small pieces; each variant owns its layout.
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { AnyAlgorithmDef } from '../../algorithms/index.js';
import {
  slotsTouched,
  statsAfterStep,
  type Step,
  type Trace,
  type VarValue,
} from '../../trace/index.js';
import { ComplexityPanel } from '../complexity.js';
import type { FormTexts } from '../input-form.js';
import { traceFacts } from '../trace-facts.js';
import type { Frame } from './permutations.js';

export type View = {
  defs: AnyAlgorithmDef[];
  def: AnyAlgorithmDef;
  trace: Trace;
  frames: Frame[][] | undefined;
  step: Step;
  stepIndex: number;
  last: number;
  playing: boolean;
  speed: number;
  texts: FormTexts;
  error: string | undefined;
  pick: (id: string) => void;
  setText: (name: string, text: string) => void;
  random: () => void;
  edgeCase: (name: string) => void;
  goTo: (index: number) => void;
  toggle: () => void;
  reset: () => void;
  setSpeed: (speed: number) => void;
};

export function arraysOf(step: Step) {
  return Object.entries(step.state).flatMap(([name, structure]) =>
    structure.kind === 'array' ? [{ name, items: structure.items }] : [],
  );
}

export function stackAt(view: View, index = view.stepIndex) {
  return view.frames?.[Math.min(index, view.frames.length - 1)];
}

export function varsAt(view: View, index = view.stepIndex) {
  const global: Array<[string, VarValue]> = Object.entries(
    view.trace.steps[index]?.marks.vars ?? {},
  );
  const active = stackAt(view, index)?.at(-1);
  return { global, active, all: [...global, ...(active?.vars ?? [])] };
}

export function stats(view: View): Array<[string, number]> {
  return Object.entries(statsAfterStep(view.trace, view.stepIndex));
}

const RELATION = {
  '-1': 'is less than',
  '0': 'equals',
  '1': 'is greater than',
};

export function describe(view: View, index = view.stepIndex): string {
  const step = view.trace.steps[index];
  if (step === undefined) return '';
  const { operation } = step;
  const items = arraysOf(step).find(
    (entry) => 'target' in operation && entry.name === operation.target,
  )?.items;
  switch (operation.op) {
    case 'init':
      return 'Ready to start.';
    case 'done': {
      const result = JSON.stringify(view.trace.result) ?? '';
      return result.length > 48 ? 'Done.' : `Done. Result: ${result}`;
    }
    case 'compare':
      return `${items?.[operation.i]?.value} ${RELATION[`${operation.result}`]} ${items?.[operation.j]?.value}`;
    case 'compareValue':
      return `${items?.[operation.i]?.value} ${RELATION[`${operation.result}`]} ${operation.value}`;
    case 'swap':
      return operation.i === operation.j
        ? `${items?.[operation.i]?.value} stays where it is`
        : `Swap ${items?.[operation.j]?.value} and ${items?.[operation.i]?.value}`;
    case 'set':
      return `Write ${operation.value} into slot ${operation.i}`;
    case 'mark': {
      const now = stackAt(view, index);
      const before = stackAt(view, index - 1);
      if (now !== undefined && before !== undefined) {
        if (now.length > before.length) return `Call ${now.at(-1)?.call}`;
        if (now.length < before.length) return `Back in ${now.at(-1)?.call}`;
      }
      const old = new Map(varsAt(view, index - 1).all);
      const changed = varsAt(view, index).all.filter(
        ([name, value]) => old.get(name) !== value,
      );
      const next = stackAt(view, index + 1);
      if (
        changed.length === 0 &&
        now !== undefined &&
        next !== undefined &&
        next.length > now.length
      ) {
        return `About to call ${next.at(-1)?.call}`;
      }
      const code = codeAt(view, index);
      const words = new Set(code.match(/[a-z]\w*/gi));
      const facts = (
        changed.length > 0
          ? changed.map(([name, value]) => `${name} is now ${value}`)
          : varsAt(view, index)
              .all.filter(([name]) => words.has(name))
              .map(([name, value]) => `${name} is ${value}`)
      ).join(', ');
      if (/^(if|while|for) /.test(code)) {
        const entered =
          view.trace.steps[index + 1]?.line === (step.line ?? 0) + 1;
        const loop = !code.startsWith('if');
        if (entered && changed.length > 0) return facts;
        const outcome = entered
          ? loop
            ? 'keep going'
            : 'go in'
          : loop
            ? 'the loop ends'
            : 'skip this part';
        return `${facts}, so ${outcome}`;
      }
      if (step.note !== undefined) return step.note;
      if (changed.length > 0) return facts;
      if (/ = /.test(code)) return facts.replace(' is ', ' stays ');
      return code === '' ? 'Ready to start.' : code;
    }
  }
}

export function codeAt(view: View, index = view.stepIndex): string {
  const line = view.trace.steps[index]?.line;
  return line === undefined ? '' : (view.def.pseudocode[line] ?? '').trim();
}

export function Chart(props: { view: View; look?: 'bars' | 'cells' }) {
  const { view, look = 'bars' } = props;
  const { step, trace } = view;
  const facts = traceFacts(trace);
  return (
    <div className={`pc-all look-${look}`}>
      {arraysOf(step).map(({ name, items }) => {
        const count = Math.max(items.length, 1);
        const [low, high] = facts.extents.get(name) ?? [0, 1];
        const span = Math.max(high - low, 1);
        const touched = slotsTouched(step.operation, name);
        const seen = new Map<number, number>();
        const pointers = facts.pointerNames.flatMap((label, tone) => {
          const pointer = step.marks.pointers[label];
          if (pointer?.target !== name || typeof pointer.at !== 'number')
            return [];
          const stack = seen.get(pointer.at) ?? 0;
          seen.set(pointer.at, stack + 1);
          const slot = Math.min(items.length, Math.max(-1, pointer.at));
          const left =
            slot < 0
              ? '-14px'
              : slot >= items.length
                ? 'calc(100% + 14px)'
                : `${((slot + 0.5) / count) * 100}%`;
          return [{ label, tone: tone % 5, stack, left }];
        });
        const ranges = facts.rangeNames.flatMap((label, tone) => {
          const range = step.marks.ranges[label];
          if (range?.target !== name) return [];
          const width = Math.max(0, range.to - range.from);
          return [{ label, tone: tone % 4, from: range.from, width }];
        });
        const tags = Object.values(step.marks.tags).flat();
        return (
          <div key={name} className="pc" style={{ maxWidth: count * 120 }}>
            <div className="pc-ranges">
              {ranges.map((range, row) => (
                <span
                  key={range.label}
                  style={{
                    left: `${((range.from + range.width / 2) / count) * 100}%`,
                    top: (row % 2) * 15,
                    color: `var(--band-${range.tone}-strong)`,
                  }}
                >
                  {range.label}
                </span>
              ))}
            </div>
            <div className="pc-plot">
              {ranges.map((range) => (
                <i
                  key={range.label}
                  className="pc-band"
                  style={{
                    left: `${(range.from / count) * 100}%`,
                    width:
                      range.width === 0 ? 4 : `${(range.width / count) * 100}%`,
                    background:
                      range.width === 0
                        ? `var(--band-${range.tone}-strong)`
                        : `var(--band-${range.tone})`,
                  }}
                />
              ))}
              <div className={`pc-bars ${low < 0 ? 'has-negative' : ''}`}>
                {items.length === 0 ? <em>empty array</em> : null}
                {items
                  .map((item, index) => ({ item, index }))
                  .toSorted((x, y) => x.item.id - y.item.id)
                  .map(({ item, index }) => {
                    const kind = touched.find(
                      (entry) => entry.index === index,
                    )?.kind;
                    const tag = tags.find(
                      (entry) => entry.target === name && entry.at === index,
                    )?.tag;
                    const height = (Math.abs(item.value) / span) * 100;
                    const zero = (-low / span) * 100;
                    return (
                      <div
                        key={item.id}
                        className={`pc-bar ${kind ?? ''} ${item.value < 0 ? 'negative' : ''}`}
                        style={{
                          left: `${(index / count) * 100}%`,
                          width: `${100 / count}%`,
                          ...(look === 'bars'
                            ? {
                                height: `${height}%`,
                                bottom: `${item.value < 0 ? zero - height : zero}%`,
                              }
                            : {}),
                          ...(tag === undefined
                            ? {}
                            : {
                                ['--fill' as string]: `var(--tag-${facts.tagNames.indexOf(tag) % 6})`,
                              }),
                        }}
                      >
                        <b>{item.value}</b>
                      </div>
                    );
                  })}
              </div>
            </div>
            <div className="pc-index">
              {items.map((_, index) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: slots
                  key={index}
                  style={{ width: `${100 / count}%` }}
                >
                  {index}
                </span>
              ))}
            </div>
            <div className="pc-pointers">
              {pointers.map(({ label, tone, stack, left }) => (
                <span
                  key={label}
                  style={{
                    left,
                    top: stack * 15,
                    color: `var(--pointer-${tone})`,
                  }}
                >
                  {stack === 0 ? <i>▲</i> : <i />}
                  {label}
                </span>
              ))}
            </div>
          </div>
        );
      })}
      {facts.tagNames.length === 0 ? null : (
        <div className="pc-legend">
          {facts.tagNames.map((tag, index) => (
            <span key={tag}>
              <i style={{ background: `var(--tag-${index % 6})` }} /> {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ThemeButton() {
  const root = document.documentElement;
  const [dark, setDark] = useState(
    root.dataset.theme === undefined
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : root.dataset.theme === 'dark',
  );
  return (
    <button
      type="button"
      aria-label={dark ? 'Use light theme' : 'Use dark theme'}
      onClick={() => {
        root.dataset.theme = dark ? 'light' : 'dark';
        setDark(!dark);
      }}
    >
      {dark ? '☀' : '☾'}
    </button>
  );
}

export function useNarrow() {
  const query = '(max-width: 760px)';
  const [narrow, setNarrow] = useState(window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setNarrow(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return narrow;
}

export function StatsLine(props: { view: View }) {
  return (
    <span className="p-stats">
      {stats(props.view)
        .map(([name, count]) => `${name} ${count}`)
        .join(' · ')}
    </span>
  );
}

export function Buttons(props: { view: View }) {
  const { view } = props;
  return (
    <>
      <button type="button" onClick={view.reset}>
        Reset
      </button>
      <button
        type="button"
        aria-label="Back"
        onClick={() => view.goTo(view.stepIndex - 1)}
      >
        ◀
      </button>
      <button type="button" className="go" onClick={view.toggle}>
        {view.playing ? 'Pause' : 'Play'}
      </button>
      <button
        type="button"
        aria-label="Forward"
        onClick={() => view.goTo(view.stepIndex + 1)}
      >
        ▶
      </button>
    </>
  );
}

export function Transport(props: { view: View }) {
  const { view } = props;
  return (
    <div className="p-transport">
      <Buttons view={view} />
      <Scrubber view={view} />
      <output>{`${view.stepIndex + 1} / ${view.last + 1}`}</output>
      <Speed view={view} />
    </div>
  );
}

export function Picker(props: { view: View }) {
  const { view } = props;
  return (
    <div className="p-head">
      <select
        className="p-picker"
        aria-label="Algorithm"
        value={view.def.id}
        onChange={(event) => view.pick(event.target.value)}
      >
        {view.defs.map((def) => (
          <option key={def.id} value={def.id}>
            {def.name}
          </option>
        ))}
      </select>
      <ThemeButton />
    </div>
  );
}

export function InputBar(props: { view: View }) {
  const { view } = props;
  return (
    <div className="p-input">
      {view.def.input.map((field) => (
        <label key={field.name}>
          <span>{field.name}</span>
          <input
            type="text"
            value={view.texts[field.name] ?? ''}
            onChange={(event) => view.setText(field.name, event.target.value)}
          />
        </label>
      ))}
      <select
        aria-label="Edge case"
        value=""
        onChange={(event) => view.edgeCase(event.target.value)}
      >
        <option value="">Edge cases</option>
        {view.def.edgeCases?.map((edge) => (
          <option key={edge.name}>{edge.name}</option>
        ))}
      </select>
      <button type="button" onClick={view.random}>
        Random
      </button>
      {view.error === undefined ? null : <p role="alert">{view.error}</p>}
    </div>
  );
}

export function Speed(props: { view: View }) {
  const { view } = props;
  return (
    <select
      aria-label="Speed"
      value={view.speed}
      onChange={(event) => view.setSpeed(Number(event.target.value))}
    >
      {[0.5, 1, 2, 4].map((speed) => (
        <option key={speed} value={speed}>{`${speed}×`}</option>
      ))}
    </select>
  );
}

export function Scrubber(props: { view: View }) {
  const { view } = props;
  return (
    <input
      type="range"
      aria-label="Scrubber"
      min={0}
      max={view.last}
      value={view.stepIndex}
      onChange={(event) => view.goTo(Number(event.target.value))}
    />
  );
}

export function Idea(props: { view: View }) {
  return (
    <div className="p-prose">
      {props.view.def.explanation?.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </div>
  );
}

export function Questions(props: { view: View }) {
  return (
    <dl className="p-prose">
      {props.view.def.clarifyingQuestions?.map((entry) => (
        <div key={entry.question}>
          <dt>{entry.question}</dt>
          <dd>{entry.answer}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Cost(props: { view: View }) {
  const { complexity } = props.view.def;
  return complexity === undefined ? null : (
    <div className="p-prose">
      <ComplexityPanel complexity={complexity} />
    </div>
  );
}

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: element.clientWidth, height: element.clientHeight }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, ...size };
}

export function Tabs(props: {
  tabs: Array<{ name: string; body: ReactNode }>;
  className?: string;
}) {
  const { tabs, className = '' } = props;
  const [open, setOpen] = useState(tabs[0]?.name);
  const current = tabs.find((tab) => tab.name === open) ?? tabs[0];
  return (
    <div className={`p-tabs ${className}`}>
      <div role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.name}
            type="button"
            role="tab"
            aria-selected={tab === current}
            onClick={() => setOpen(tab.name)}
          >
            {tab.name}
          </button>
        ))}
      </div>
      <div role="tabpanel">{current?.body}</div>
    </div>
  );
}
