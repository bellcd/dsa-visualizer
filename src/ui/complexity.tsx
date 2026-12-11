import type { Complexity, ComplexityEntry } from '../trace/index.js';

function Entries(props: { title: string; entries: ComplexityEntry[] }) {
  const { title, entries } = props;
  return (
    <>
      <h3>{title}</h3>
      <dl>
        {entries.map((entry) => (
          <div key={entry.label}>
            <dt>
              {entry.label}: <code>{entry.bigO}</code>
            </dt>
            <dd>{entry.why}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function ComplexityPanel(props: { complexity: Complexity }) {
  const { complexity } = props;
  return (
    <section className="complexity" aria-label="Complexity">
      <h2>Complexity</h2>
      <Entries title="Time" entries={complexity.time} />
      <Entries title="Space" entries={complexity.space} />
      <h3>Terms</h3>
      <dl>
        <div>
          <dt>
            <code>O(…)</code>
          </dt>
          <dd>
            Big O: how the work grows as the input grows, ignoring constant
            factors. O(n) means the work grows in step with n.
          </dd>
        </div>
        {complexity.terms.map((term) => (
          <div key={term.symbol}>
            <dt>
              <code>{term.symbol}</code>
            </dt>
            <dd>{term.meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
