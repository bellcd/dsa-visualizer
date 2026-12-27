import { useEffect, useMemo, useState } from 'react';
import type { AlgorithmGroup, AnyAlgorithmDef } from '../algorithms/index.js';
import { ClarifyingQuestionsDrawer } from './clarifying-questions.js';
import { ComplexityPanel } from './complexity.js';
import {
  type FormTexts,
  randomInput,
  textsFromInput,
  traceFromTexts,
} from './input-form.js';
import { Player } from './player.js';
import { ThemeToggle } from './theme-toggle.js';
import { buildSearch, parseUrlState } from './url-state.js';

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
  error: string | undefined;
  onTextChange: (name: string, text: string) => void;
  onSeedChange: (seed: number) => void;
  onRandom: () => void;
  onEdgeCase: (input: Record<string, unknown>) => void;
}) {
  const {
    def,
    texts,
    seed,
    error,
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
              aria-invalid={error !== undefined}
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
      {error === undefined ? null : <p role="alert">{error}</p>}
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

  const picker = (
    <nav aria-label="Algorithm picker">
      {groups.map((group) => (
        <section key={group.name}>
          <h2>{group.name}</h2>
          <ul>
            {group.defs.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-current={entry.id === def?.id ? 'true' : undefined}
                  onClick={() => pick(entry)}
                >
                  {entry.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
  const form =
    def === undefined ? null : (
      <InputForm
        def={def}
        texts={texts}
        seed={seed}
        error={outcome?.kind === 'error' ? outcome.message : undefined}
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
  const player =
    outcome?.kind === 'trace' ? (
      <Player
        trace={outcome.trace}
        stepIndex={clampedStepIndex}
        onStepIndexChange={setStepIndex}
      />
    ) : null;
  const complexity =
    def?.complexity === undefined ? null : (
      <ComplexityPanel complexity={def.complexity} />
    );

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          DSA visualizer
        </div>
        {picker}
        <div className="sidebar-footer">
          <ThemeToggle />
        </div>
      </aside>
      <main className="content">
        <header className="page-header">
          <p className="eyebrow">Algorithm</p>
          <h1>{def?.name ?? 'DSA visualizer'}</h1>
          {def?.explanation?.map((paragraph) => (
            <p key={paragraph} className="explanation">
              {paragraph}
            </p>
          ))}
        </header>
        {player === null ? null : <div className="stage">{player}</div>}
        <div className="drawers">
          <details className="drawer" open>
            <summary>
              <h2>Input</h2>
            </summary>
            {form}
          </details>
          <ClarifyingQuestionsDrawer questions={def?.clarifyingQuestions} />
          {complexity === null ? null : (
            <details className="drawer" open>
              <summary>
                <h2>Complexity</h2>
              </summary>
              {complexity}
            </details>
          )}
        </div>
      </main>
    </div>
  );
}
