// PROTOTYPE for VS-104, throwaway. Five page layouts at `?variant=A` to `E`, plus `now` for today's page.
import { useEffect, useMemo, useState } from 'react';
import { type AnyAlgorithmDef, menuGroups } from '../../algorithms/index.js';
import { App } from '../app.js';
import { randomInput, textsFromInput, traceFromTexts } from '../input-form.js';
import { parseUrlState } from '../url-state.js';
import { lastFrames, permutationsDef } from './permutations.js';
import './prototype.css';
import type { View } from './shared.js';
import { VariantA } from './variant-a.js';
import { VariantB } from './variant-b.js';
import { VariantC } from './variant-c.js';
import { VariantD } from './variant-d.js';
import { VariantE } from './variant-e.js';

const VARIANTS = [
  { key: 'A', name: 'Workbench', Component: VariantA },
  { key: 'B', name: 'Story', Component: VariantB },
  { key: 'C', name: 'Theatre', Component: VariantC },
  { key: 'D', name: 'Run map', Component: VariantD },
  { key: 'E', name: 'Living code', Component: VariantE },
  { key: 'now', name: "Today's page", Component: undefined },
];
const INTERVAL_MS = 1100;

const defs = [
  ...menuGroups('').flatMap((group) => group.defs),
  permutationsDef as unknown as AnyAlgorithmDef,
];
const bubble =
  defs.find((def) => def.id === 'bubble-sort-early-exit') ?? defs[0];
const startTexts = (def: AnyAlgorithmDef) =>
  textsFromInput(def.input, def.defaultInput ?? randomInput(def.input, 1));

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLInputElement && target.type !== 'range')
  );
}

export function PrototypeApp() {
  const query = new URLSearchParams(location.search);
  const framed = query.has('framed');
  const initial = parseUrlState(location.search);
  const [variant, setVariant] = useState(query.get('variant') ?? 'A');
  const [phone, setPhone] = useState(false);
  const [def, setDef] = useState(
    defs.find((entry) => entry.id === initial.algorithmId) ?? bubble,
  );
  if (def === undefined) throw new Error('No algorithms');
  const [texts, setTexts] = useState(initial.texts ?? startTexts(def));
  const [index, setIndex] = useState(initial.stepIndex ?? 0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [good, setGood] = useState(() => traceFor(def, texts));

  const outcome = useMemo(() => traceFor(def, texts), [def, texts]);
  useEffect(() => {
    if (outcome.trace !== undefined) setGood(outcome);
  }, [outcome]);
  const shown = outcome.trace === undefined ? good : outcome;
  const { trace } = shown;
  const last = trace === undefined ? 0 : trace.steps.length - 1;
  const stepIndex = Math.min(last, index);
  const goTo = (next: number) => setIndex(Math.min(last, Math.max(0, next)));
  const toggle = () => {
    if (!playing && stepIndex === last) setIndex(0);
    setPlaying(!playing);
  };
  const cycle = (by: number) => {
    const at = VARIANTS.findIndex((entry) => entry.key === variant);
    const next = VARIANTS[(at + by + VARIANTS.length) % VARIANTS.length];
    if (next !== undefined) setVariant(next.key);
  };

  useEffect(() => {
    if (!playing) return;
    if (stepIndex >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(
      () => setIndex(stepIndex + 1),
      INTERVAL_MS / speed,
    );
    return () => clearTimeout(timer);
  }, [playing, stepIndex, last, speed]);

  const params = new URLSearchParams({
    variant,
    alg: def.id,
    input: JSON.stringify(texts),
    step: `${stepIndex + 1}`,
  });
  const search = `?${params.toString()}${framed ? '&framed' : ''}`;
  useEffect(() => {
    history.replaceState(undefined, '', search);
  }, [search]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.ctrlKey || event.metaKey) return;
      const actions = new Map([
        ['[', () => cycle(-1)],
        [']', () => cycle(1)],
        ['ArrowLeft', () => goTo(stepIndex - 1)],
        ['ArrowRight', () => goTo(stepIndex + 1)],
        ['Home', () => goTo(0)],
        ['End', () => goTo(last)],
        [' ', toggle],
      ]);
      const action = actions.get(event.key);
      if (
        action === undefined ||
        (variant === 'now' && !'[]'.includes(event.key))
      )
        return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const current =
    VARIANTS.find((entry) => entry.key === variant) ?? VARIANTS[0];
  const step = trace?.steps[stepIndex];
  if (current === undefined || trace === undefined || step === undefined)
    return <p>Bad input</p>;
  const change = (next: AnyAlgorithmDef, nextTexts: Record<string, string>) => {
    setDef(next);
    setTexts(nextTexts);
    setIndex(0);
    setPlaying(false);
  };
  const view: View = {
    defs,
    def: shown.def,
    trace,
    frames: shown.frames,
    step,
    stepIndex,
    last,
    playing,
    speed,
    texts,
    error: outcome.error,
    reset: () => {
      setPlaying(false);
      setIndex(0);
    },
    goTo,
    toggle,
    setSpeed,
    pick: (id) => {
      const next = defs.find((entry) => entry.id === id);
      if (next !== undefined) change(next, startTexts(next));
    },
    setText: (name, text) => change(def, { ...texts, [name]: text }),
    random: () =>
      change(
        def,
        textsFromInput(
          def.input,
          randomInput(def.input, Math.floor(Math.random() * 1e6)),
        ),
      ),
    edgeCase: (name) => {
      const edge = def.edgeCases?.find((entry) => entry.name === name);
      if (edge !== undefined)
        change(def, textsFromInput(def.input, edge.input));
    },
  };
  const page =
    current.Component === undefined ? (
      <div className="proto-now">
        <App
          search={location.search}
          menuGroups={menuGroups}
          onSearchChange={() => {}}
          newSeed={() => Math.floor(Math.random() * 1e6)}
        />
      </div>
    ) : (
      <current.Component view={view} />
    );
  return (
    <div className={`proto ${framed ? 'framed' : ''}`}>
      {phone ? (
        <div className="proto-desk">
          <iframe key={variant} title="Phone view" src={`${search}&framed`} />
        </div>
      ) : (
        page
      )}
      {framed ? null : (
        <div className="proto-bar">
          <button
            type="button"
            aria-label="Previous layout"
            onClick={() => cycle(-1)}
          >
            ←
          </button>
          <strong>{`${current.key === 'now' ? '' : `${current.key}  `}${current.name}`}</strong>
          <button
            type="button"
            aria-label="Next layout"
            onClick={() => cycle(1)}
          >
            →
          </button>
          <button
            type="button"
            className="proto-phone"
            aria-pressed={phone}
            onClick={() => setPhone(!phone)}
          >
            Phone view
          </button>
        </div>
      )}
    </div>
  );
}

function traceFor(def: AnyAlgorithmDef, texts: Record<string, string>) {
  const outcome = traceFromTexts({ def, texts, seed: 1 });
  return outcome.kind === 'error'
    ? { def, trace: undefined, frames: undefined, error: outcome.message }
    : {
        def,
        trace: outcome.trace,
        frames: def.id === permutationsDef.id ? lastFrames() : undefined,
        error: undefined,
      };
}
