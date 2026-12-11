import { useMemo, useState } from 'react';
import type { AlgorithmGroup, AnyAlgorithmDef } from '../algorithms/index.js';
import {
  type FormTexts,
  randomInput,
  textsFromInput,
  traceFromTexts,
} from './input-form.js';
import { Player } from './player.js';
import { ThemeToggle } from './theme-toggle.js';

const DEFAULT_SEED = 1;

type AppProps = {
  search: string;
  menuGroups: (search: string) => readonly AlgorithmGroup[];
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
}) {
  const { def, texts, seed, error, onTextChange, onSeedChange, onRandom } =
    props;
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
      {error === undefined ? null : <p role="alert">{error}</p>}
    </form>
  );
}

export function App(props: AppProps) {
  const { search, menuGroups, newSeed } = props;
  const groups = menuGroups(search);
  const firstDef = groups.flatMap((group) => group.defs)[0];
  const [def, setDef] = useState<AnyAlgorithmDef | undefined>(firstDef);
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [texts, setTexts] = useState<FormTexts>(
    firstDef === undefined ? {} : defaultTexts(firstDef, seed),
  );

  const [stepIndex, setStepIndex] = useState(0);

  const outcome = useMemo(
    () =>
      def === undefined ? undefined : traceFromTexts({ def, texts, seed }),
    [def, texts, seed],
  );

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

  return (
    <main>
      <h1>DSA visualizer</h1>
      <ThemeToggle />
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
      {def === undefined ? null : (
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
        />
      )}
      {outcome?.kind === 'trace' ? (
        <Player
          trace={outcome.trace}
          stepIndex={stepIndex}
          onStepIndexChange={setStepIndex}
        />
      ) : null}
    </main>
  );
}
