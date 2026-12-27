// PROTOTYPE E, Living code: the pseudocode is the page. Values, run counts and waiting calls are written onto its lines; the picture stays put beside it.
import {
  Chart,
  Cost,
  describe,
  Idea,
  InputBar,
  Picker,
  Questions,
  stackAt,
  StatsLine,
  Transport,
  varsAt,
  type View,
} from './shared.js';

export function VariantE({ view }: { view: View }) {
  const { trace, stepIndex, step, def } = view;
  const hits = def.pseudocode.map(
    (_, row) =>
      trace.steps.slice(0, stepIndex + 1).filter((entry) => entry.line === row)
        .length,
  );
  const most = Math.max(1, ...hits);
  const vars = varsAt(view).all;
  const paused = stackAt(view)?.slice(0, -1) ?? [];
  return (
    <div className="ve">
      <header>
        <Picker view={view} />
        <div className="wide">
          <InputBar view={view} />
        </div>
        <details className="narrow">
          <summary>Change input</summary>
          <InputBar view={view} />
        </details>
      </header>
      <div className="e-main">
        <div className="e-code">
          <div className="e-heads">
            <span>Times run</span>
            <span>Code, with values right now</span>
          </div>
          <ol>
            {def.pseudocode.map((text, line) => {
              const words = new Set(text.match(/[a-z]\w*/gi));
              const values = vars.filter(([name]) => words.has(name));
              const waiting = paused.filter((frame) => frame.line === line);
              const indent = text.length - text.trimStart().length;
              const count = hits[line] ?? 0;
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: static rows
                <li key={line} className={step.line === line ? 'now' : ''}>
                  <span
                    className={`e-hits ${count === 0 ? 'none' : ''}`}
                    title={`This line has run ${count} times so far`}
                  >
                    <i>
                      <u style={{ width: `${(count / most) * 100}%` }} />
                    </i>
                    {`${count}×`}
                  </span>
                  <div
                    className="e-line"
                    style={{ paddingLeft: `${indent * 11}px` }}
                  >
                    <code>{text.trimStart()}</code>
                    <span className="e-values">
                      {values.map(([name, value]) => (
                        <span key={name}>{`${name} = ${value}`}</span>
                      ))}
                    </span>
                    {waiting.map((frame) => (
                      <span key={frame.call} className="e-wait">
                        {`⏸ ${frame.call} is waiting here${frame.vars.length === 0 ? '' : ` with ${frame.vars.map(([name, value]) => `${name} = ${value}`).join(', ')}`}`}
                      </span>
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="e-card">
          <p>{describe(view)}</p>
          <Chart view={view} look="cells" />
          <StatsLine view={view} />
        </div>
      </div>
      <div className="e-dock">
        <Transport view={view} />
      </div>
      <div className="e-read">
        <section>
          <h2>The idea</h2>
          <Idea view={view} />
        </section>
        <section>
          <h2>Complexity</h2>
          <Cost view={view} />
        </section>
        <section>
          <h2>Questions</h2>
          <Questions view={view} />
        </section>
      </div>
    </div>
  );
}
