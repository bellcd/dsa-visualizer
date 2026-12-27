// PROTOTYPE C, Theatre: a video player. The picture fills the screen, words arrive as subtitles, reading opens on request.
import { useState } from 'react';
import {
  Buttons,
  StatsLine,
  Chart,
  codeAt,
  Cost,
  describe,
  Idea,
  InputBar,
  Picker,
  Questions,
  Scrubber,
  Speed,
  stackAt,
  varsAt,
  type View,
} from './shared.js';

export function VariantC({ view }: { view: View }) {
  const [sheet, setSheet] = useState<string | undefined>(undefined);
  const { step, stepIndex, last } = view;
  const stack = stackAt(view);
  const sheets = new Map([
    [
      'Code',
      <pre key="code">
        {view.def.pseudocode.map((text, row) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static rows
          <code key={row} className={step.line === row ? 'now' : ''}>
            {text}
          </code>
        ))}
      </pre>,
    ],
    ['Input', <InputBar key="input" view={view} />],
    ['Complexity', <Cost key="cost" view={view} />],
    ['Questions', <Questions key="questions" view={view} />],
  ]);
  return (
    <div className="vc">
      <div className="c-top">
        <Picker view={view} />
        <StatsLine view={view} />
        <nav>
          {[...sheets.keys()].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={sheet === name}
              onClick={() => setSheet(sheet === name ? undefined : name)}
            >
              {name}
            </button>
          ))}
        </nav>
      </div>
      <div className="c-stage">
        <Chart view={view} />
        <div className="c-hud">
          {varsAt(view).all.map(([name, value]) => (
            <span key={name}>
              <small>{name}</small>
              {`${value}`}
            </span>
          ))}
        </div>
        {stack === undefined ? null : (
          <div className="c-cards">
            {stack.map((frame, row) => (
              <div
                key={frame.call}
                className={row === stack.length - 1 ? 'now' : ''}
                style={{ transform: `translate(${row * 10}px, ${row * 46}px)` }}
              >
                {frame.call}
                <small>
                  {row === stack.length - 1
                    ? 'running'
                    : `waiting, line ${frame.line + 1}`}
                </small>
              </div>
            ))}
          </div>
        )}
        <button
          type="button"
          className="c-tap back"
          aria-label="Back"
          onClick={() => view.goTo(stepIndex - 1)}
        />
        <button
          type="button"
          className="c-tap next"
          aria-label="Forward"
          onClick={() => view.goTo(stepIndex + 1)}
        />
        {stepIndex === 0 && !view.playing ? (
          <div className="c-title">
            <h1>{view.def.name}</h1>
            <Idea view={view} />
            <button type="button" className="go" onClick={view.toggle}>
              Play
            </button>
          </div>
        ) : null}
      </div>
      <div className="c-caption">
        <p>{describe(view)}</p>
        <code>{codeAt(view) || '\u00a0'}</code>
      </div>
      <div className="c-controls">
        <Buttons view={view} />
        <div className="c-track">
          <div aria-hidden="true">
            {view.trace.steps.map((entry, index) =>
              entry.operation.op === 'swap' || entry.operation.op === 'set' ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: steps are static
                <i
                  key={index}
                  style={{ left: `${(index / Math.max(last, 1)) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <Scrubber view={view} />
        </div>
        <output>{`${stepIndex + 1}/${last + 1}`}</output>
        <Speed view={view} />
      </div>
      {sheet === undefined ? null : (
        <aside className="c-sheet">
          <button type="button" onClick={() => setSheet(undefined)}>
            Close
          </button>
          <h2>{sheet}</h2>
          {sheets.get(sheet)}
        </aside>
      )}
    </div>
  );
}
