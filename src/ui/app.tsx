import { useEffect, useMemo, useState } from 'react';
import type { AlgorithmGroup, AnyAlgorithmDef } from '../algorithms/index.js';
import { AlgorithmPicker } from './algorithm-picker.js';
import { DetailTabs } from './detail-tabs.js';
import {
  type FormTexts,
  randomInput,
  textsFromInput,
  traceFromTexts,
} from './input-form.js';
import { Pseudocode } from './step-panels.js';
import type { Tab } from './tabs.js';
import { ThemeToggle } from './theme-toggle.js';
import { buildSearch, parseUrlState } from './url-state.js';
import { usePhone } from './use-phone.js';
import { Workbench } from './workbench.js';

const DEFAULT_SEED = 1;

type AppProps = {
  search: string;
  menuGroups: (search: string) => readonly AlgorithmGroup[];
  onSearchChange: (search: string) => void;
  newSeed: () => number;
};

function defaultTexts(def: AnyAlgorithmDef, seed: number): FormTexts {
  return textsFromInput(
    def.input,
    def.defaultInput ?? randomInput(def.input, seed),
  );
}

function InputForm(props: {
  def: AnyAlgorithmDef;
  texts: FormTexts;
  seed: number;
  invalid: boolean;
  onTextChange: (name: string, text: string) => void;
  onSeedChange: (seed: number) => void;
  onRandom: () => void;
  onEdgeCase: (input: Record<string, unknown>) => void;
}) {
  const {
    def,
    texts,
    seed,
    invalid,
    onTextChange,
    onSeedChange,
    onRandom,
    onEdgeCase,
  } = props;
  return (
    <form aria-label="Input" onSubmit={(event) => event.preventDefault()}>
      {def.input.map((field) => (
        <div key={field.name} className="field">
          <label htmlFor={`field-${field.name}`}>{field.name}</label>
          {field.kind === 'choice' ? (
            <select
              id={`field-${field.name}`}
              value={texts[field.name] ?? ''}
              onChange={(event) => onTextChange(field.name, event.target.value)}
            >
              {field.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={`field-${field.name}`}
              type="text"
              value={texts[field.name] ?? ''}
              aria-invalid={invalid}
              onChange={(event) => onTextChange(field.name, event.target.value)}
            />
          )}
        </div>
      ))}
      <div className="field">
        <label htmlFor="seed">Seed</label>
        <input
          id="seed"
          type="number"
          min={0}
          value={seed}
          onChange={(event) =>
            onSeedChange(Math.max(0, Math.trunc(Number(event.target.value))))
          }
        />
      </div>
      <button type="button" onClick={onRandom}>
        Random
      </button>
      {def.edgeCases === undefined ? null : (
        <fieldset className="edge-cases">
          <legend>Edge cases</legend>
          {def.edgeCases.map((edgeCase) => (
            <button
              key={edgeCase.name}
              type="button"
              onClick={() => onEdgeCase(edgeCase.input)}
            >
              {edgeCase.name}
            </button>
          ))}
        </fieldset>
      )}
    </form>
  );
}

export function App(props: AppProps) {
  const { search, menuGroups, onSearchChange, newSeed } = props;
  const groups = menuGroups(search);
  const defs = groups.flatMap((group) => group.defs);
  const initial = parseUrlState(search);
  const initialDef =
    defs.find((def) => def.id === initial.algorithmId) ?? defs[0];
  const [def, setDef] = useState<AnyAlgorithmDef | undefined>(initialDef);
  const [seed, setSeed] = useState(initial.seed ?? DEFAULT_SEED);
  const [texts, setTexts] = useState<FormTexts>(
    initial.texts ??
      (initialDef === undefined ? {} : defaultTexts(initialDef, seed)),
  );
  const [stepIndex, setStepIndex] = useState(initial.stepIndex ?? 0);
  const phone = usePhone();
  const [tabId, setTabId] = useState<string | undefined>(undefined);

  const outcome = useMemo(
    () =>
      def === undefined ? undefined : traceFromTexts({ def, texts, seed }),
    [def, texts, seed],
  );
  const clampedStepIndex =
    outcome?.kind === 'trace'
      ? Math.min(outcome.trace.steps.length - 1, stepIndex)
      : 0;

  useEffect(() => {
    if (def === undefined) return;
    onSearchChange(
      buildSearch({
        currentSearch: search,
        algorithmId: def.id,
        texts,
        seed,
        stepIndex: clampedStepIndex,
      }),
    );
  }, [def, texts, seed, clampedStepIndex, search, onSearchChange]);

  const pick = (next: AnyAlgorithmDef) => {
    setDef(next);
    setTexts(defaultTexts(next, seed));
    setStepIndex(0);
  };
  const random = () => {
    if (def === undefined) return;
    const nextSeed = newSeed();
    setSeed(nextSeed);
    setTexts(textsFromInput(def.input, randomInput(def.input, nextSeed)));
    setStepIndex(0);
  };

  const error = outcome?.kind === 'error' ? outcome.message : undefined;
  const form =
    def === undefined ? null : (
      <InputForm
        def={def}
        texts={texts}
        seed={seed}
        invalid={error !== undefined}
        onTextChange={(name, text) => {
          setTexts({ ...texts, [name]: text });
          setStepIndex(0);
        }}
        onSeedChange={(nextSeed) => {
          setSeed(nextSeed);
          setStepIndex(0);
        }}
        onRandom={random}
        onEdgeCase={(input) => {
          setTexts(textsFromInput(def.input, input));
          setStepIndex(0);
        }}
      />
    );
  const trace = outcome?.kind === 'trace' ? outcome.trace : undefined;
  const pseudocodeTab: Tab | undefined =
    phone && trace !== undefined
      ? {
          id: 'pseudocode',
          label: 'Pseudocode',
          content: <Pseudocode trace={trace} stepIndex={clampedStepIndex} />,
        }
      : undefined;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">DSA visualizer</span>
        </div>
        <AlgorithmPicker groups={groups} currentId={def?.id} onPick={pick} />
        <h1>{def?.name ?? 'DSA visualizer'}</h1>
        <ThemeToggle />
      </header>
      {error === undefined ? null : (
        <p role="alert" className="input-error">
          {error}
        </p>
      )}
      {trace === undefined ? (
        <div className="workbench" />
      ) : (
        <Workbench
          trace={trace}
          stepIndex={clampedStepIndex}
          onStepIndexChange={setStepIndex}
          phone={phone}
        />
      )}
      <DetailTabs
        def={def}
        trace={trace}
        stepIndex={clampedStepIndex}
        form={form}
        leadingTab={pseudocodeTab}
        selectedId={tabId}
        onSelect={setTabId}
      />
    </div>
  );
}
