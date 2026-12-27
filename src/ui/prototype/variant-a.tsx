// PROTOTYPE A, Workbench: a debugger. Every pane fits one screen; nothing on the page scrolls.
import {
  Chart,
  Cost,
  Idea,
  InputBar,
  Picker,
  Questions,
  stackAt,
  StatsLine,
  Tabs,
  Transport,
  varsAt,
  type View,
} from './shared.js';

function Code({ view }: { view: View }) {
  const paused = stackAt(view)?.slice(0, -1) ?? [];
  return (
    <ol className="a-code">
      {view.def.pseudocode.map((text, row) => {
        const waiting = paused.filter((frame) => frame.line === row).length;
        return (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: static rows
            key={row}
            className={
              view.step.line === row ? 'now' : waiting > 0 ? 'waiting' : ''
            }
          >
            <code>{text}</code>
            {waiting > 0 ? <small>{`⏸ ${waiting}`}</small> : null}
          </li>
        );
      })}
    </ol>
  );
}

function State({ view }: { view: View }) {
  const { global, active } = varsAt(view);
  const stack = stackAt(view);
  return (
    <div className="a-state">
      <h3>{active === undefined ? 'Variables' : 'Global'}</h3>
      <table>
        <tbody>
          {global.map(([name, value]) => (
            <tr key={name}>
              <th>{name}</th>
              <td>{`${value}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {active === undefined || active.vars.length === 0 ? null : (
        <>
          <h3>{active.call}</h3>
          <table>
            <tbody>
              {active.vars.map(([name, value]) => (
                <tr key={name}>
                  <th>{name}</th>
                  <td>{`${value}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {stack === undefined ? null : (
        <>
          <h3>Call stack</h3>
          <ol className="a-stack">
            {stack.toReversed().map((frame, row) => (
              <li key={frame.call} className={row === 0 ? 'now' : ''}>
                <b>{row === 0 ? '▶' : '⏸'}</b> {frame.call}
                <small>{`line ${frame.line + 1}`}</small>
              </li>
            ))}
          </ol>
        </>
      )}
      <h3>Stats</h3>
      <p className="a-stats">
        <StatsLine view={view} />
      </p>
    </div>
  );
}

export function VariantA({ view }: { view: View }) {
  const reading = [
    { name: 'Idea', body: <Idea view={view} /> },
    { name: 'Questions', body: <Questions view={view} /> },
    { name: 'Complexity', body: <Cost view={view} /> },
  ];
  return (
    <div className="va">
      <header>
        <Picker view={view} />
        <div className="wide">
          <InputBar view={view} />
        </div>
      </header>
      <section className="a-left wide">
        <h3>Pseudocode</h3>
        <Code view={view} />
      </section>
      <section className="a-chart">
        <Chart view={view} />
      </section>
      <section className="a-right wide">
        <State view={view} />
      </section>
      <Tabs className="a-read wide" tabs={reading} />
      <Tabs
        className="a-phone narrow"
        tabs={[
          { name: 'Code', body: <Code view={view} /> },
          { name: 'State', body: <State view={view} /> },
          { name: 'Input', body: <InputBar view={view} /> },
          ...reading,
        ]}
      />
      <footer>
        <Transport view={view} />
      </footer>
    </div>
  );
}
