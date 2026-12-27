import { type Step, statsAfterStep, type Trace } from '../trace/index.js';
import { stepSentence } from './step-sentence.js';

function stepAt(trace: Trace, stepIndex: number): Step {
  const step = trace.steps[stepIndex];
  if (step === undefined) {
    throw new RangeError(`Step ${stepIndex} is out of range`);
  }
  return step;
}

export function Variables(props: { trace: Trace; stepIndex: number }) {
  const { trace, stepIndex } = props;
  const entries = Object.entries(stepAt(trace, stepIndex).marks.vars);
  return (
    <section className="panel" aria-label="Variables">
      <h2>Variables</h2>
      {entries.length === 0 ? (
        <p className="panel-empty">none</p>
      ) : (
        <dl className="variables">
          {entries.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export function Stats(props: { trace: Trace; stepIndex: number }) {
  const { trace, stepIndex } = props;
  const counts = statsAfterStep(trace, stepIndex);
  const names = Object.keys(trace.stats);
  return (
    <dl className="variables" aria-label="Stats">
      {names.map((name) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{String(counts[name] ?? 0)}</dd>
        </div>
      ))}
    </dl>
  );
}

function DepthBadge(props: { step: Step }) {
  const { depth } = props.step;
  return depth === undefined ? null : (
    <span className="depth-badge">{`depth ${depth}`}</span>
  );
}

export function Pseudocode(props: { trace: Trace; stepIndex: number }) {
  const { trace, stepIndex } = props;
  const step = stepAt(trace, stepIndex);
  return (
    <section className="panel" aria-label="Pseudocode">
      <h2>Pseudocode</h2>
      <DepthBadge step={step} />
      <ol className="pseudocode">
        {trace.algorithm.pseudocode.map((text, row) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: pseudocode rows are static
            key={row}
            className={step.line === row ? 'code-line current' : 'code-line'}
            aria-current={step.line === row ? 'step' : undefined}
          >
            <code>{text}</code>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function CurrentLine(props: { trace: Trace; stepIndex: number }) {
  const { trace, stepIndex } = props;
  const step = stepAt(trace, stepIndex);
  const text =
    step.line === undefined ? undefined : trace.algorithm.pseudocode[step.line];
  return (
    <section className="panel current-line" aria-label="Current line">
      <code className="code-line current">{text ?? '…'}</code>
      <DepthBadge step={step} />
    </section>
  );
}

export function StepSentence(props: { trace: Trace; stepIndex: number }) {
  const { trace, stepIndex } = props;
  return (
    <p className="sentence" aria-live="polite">
      {stepSentence(stepAt(trace, stepIndex))}
    </p>
  );
}
