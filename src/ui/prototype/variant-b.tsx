// PROTOTYPE B, Story: every step is a line of text you scroll through, and the picture follows. Reading and input sit in their own section.
import { useLayoutEffect, useRef } from 'react';
import {
  Chart,
  codeAt,
  Cost,
  describe,
  Idea,
  InputBar,
  Picker,
  Questions,
  stackAt,
  StatsLine,
  Tabs,
  Transport,
  useNarrow,
  varsAt,
  type View,
} from './shared.js';

const ROW = 76;

function Steps({ view }: { view: View }) {
  const { stepIndex, goTo, last } = view;
  const feed = useRef<HTMLDivElement>(null);
  const indexAt = (box: HTMLDivElement) =>
    Math.min(last, Math.max(0, Math.round(box.scrollTop / ROW)));
  useLayoutEffect(() => {
    const box = feed.current;
    if (box !== null && indexAt(box) !== stepIndex)
      box.scrollTop = ROW * stepIndex;
  });
  return (
    <div
      className="b-feed"
      ref={feed}
      onScroll={(event) => {
        const next = indexAt(event.currentTarget);
        if (next !== stepIndex) goTo(next);
      }}
    >
      <div className="b-steps">
        {view.trace.steps.map((step, index) => {
          const depth = Math.max(0, (stackAt(view, index)?.length ?? 1) - 1);
          return (
            <button
              type="button"
              // biome-ignore lint/suspicious/noArrayIndexKey: steps are static
              key={index}
              className={`b-step ${step.operation.op} ${index === stepIndex ? 'now' : ''}`}
              style={{ height: ROW, paddingLeft: 28 + depth * 16 }}
              onClick={() => goTo(index)}
            >
              <span>{describe(view, index)}</span>
              <code>{codeAt(view, index)}</code>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VariantB({ view }: { view: View }) {
  const narrow = useNarrow();
  const stack = stackAt(view);
  const steps = { name: 'Steps', body: <Steps view={view} /> };
  const reading = [
    { name: 'Idea', body: <Idea view={view} /> },
    { name: 'Input', body: <InputBar view={view} /> },
    { name: 'Complexity', body: <Cost view={view} /> },
    { name: 'Questions', body: <Questions view={view} /> },
  ];
  return (
    <div className="vb">
      <header>
        <Picker view={view} />
        <StatsLine view={view} />
      </header>
      <div className="b-stage">
        <Chart view={view} />
        <div className="b-chips">
          {varsAt(view).all.map(([name, value]) => (
            <span key={name}>
              {name} <b>{`${value}`}</b>
            </span>
          ))}
        </div>
        {stack === undefined ? null : (
          <div className="b-crumbs">
            {stack.map((frame) => (
              <span key={frame.call}>{frame.call}</span>
            ))}
          </div>
        )}
      </div>
      {narrow ? null : (
        <section className="b-story">
          <h3>Steps</h3>
          <Steps view={view} />
        </section>
      )}
      <Tabs
        key={`${narrow}`}
        className="b-read"
        tabs={narrow ? [steps, ...reading] : reading}
      />
      <footer>
        <Transport view={view} />
      </footer>
    </div>
  );
}
