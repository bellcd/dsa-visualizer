import type { AlgorithmGroup } from '../algorithms/index.js';
import type { Trace } from '../trace/index.js';
import { renderStep } from './render-step.js';

export function App({
  search,
  menuGroups,
  trace,
}: {
  search: string;
  menuGroups: (search: string) => readonly AlgorithmGroup[];
  trace: Trace;
}) {
  return (
    <main>
      <h1>DSA visualizer</h1>
      <nav aria-label="Algorithm picker">
        {menuGroups(search).map((group) => (
          <section key={group.name}>
            <h2>{group.name}</h2>
            <ul>
              {group.defs.map((def) => (
                <li key={def.id}>{def.name}</li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      {renderStep(trace, 0)}
    </main>
  );
}
