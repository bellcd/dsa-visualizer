import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { binarySearchDef } from '../algorithms/binary-search.js';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { reverseInPlaceDef } from '../algorithms/reverse-in-place.js';
import { type Trace, trace } from '../trace/index.js';
import { Chart } from './chart.js';
import { traceFacts } from './trace-facts.js';

function countingTrace(source: Trace): { proxied: Trace; reads: string[] } {
  const reads: string[] = [];
  const steps = new Proxy(source.steps, {
    get(target, key, receiver) {
      if (typeof key === 'string') reads.push(key);
      return Reflect.get(target, key, receiver);
    },
  });
  return { proxied: { ...source, steps }, reads };
}

test('Chart reads only the shown step once the trace facts are computed', () => {
  const { proxied, reads } = countingTrace(
    trace(demoSwapDef, { values: [5, 2, -8, 1, 12] }),
  );
  renderToStaticMarkup(<Chart trace={proxied} stepIndex={0} phone={false} />);
  reads.length = 0;
  renderToStaticMarkup(<Chart trace={proxied} stepIndex={3} phone={false} />);
  expect(reads.sort()).toEqual(['3', 'length']);
});

test('traceFacts returns the same facts for the same trace object', () => {
  const source = trace(demoSwapDef, { values: [3, 1, 4, 1, 5] });
  expect(traceFacts(source)).toBe(traceFacts(source));
});

test('traceFacts keeps extents separate between different traces', () => {
  const tall = trace(demoSwapDef, { values: [99, 1, 2, 3, 4] });
  const short = trace(demoSwapDef, { values: [2, 1, 1, 1, 1] });
  traceFacts(tall);
  expect(traceFacts(short).extents.get('a')).toEqual([0, 2]);
});

test('Chart scales a trace by its own extent after rendering a taller trace', () => {
  const tall = trace(demoSwapDef, { values: [99, 1, 2, 3, 4] });
  const short = trace(demoSwapDef, { values: [2, 1, 1, 1, 1] });
  renderToStaticMarkup(<Chart trace={tall} stepIndex={0} phone={false} />);
  const fresh = renderToStaticMarkup(
    <Chart trace={short} stepIndex={0} phone={false} />,
  );
  const alone = renderToStaticMarkup(
    <Chart
      trace={trace(demoSwapDef, { values: [2, 1, 1, 1, 1] })}
      stepIndex={0}
      phone={false}
    />,
  );
  expect(fresh).toBe(alone);
});

test('traceFacts lists every range name in the trace, sorted', () => {
  const reversal = trace(reverseInPlaceDef, { values: [1, 2, 3] });
  expect(traceFacts(reversal).rangeNames).toEqual(['done-left', 'done-right']);
});

test('traceFacts lists every pointer name in the order it first appears', () => {
  const search = trace(binarySearchDef, { values: [1, 3, 5], target: 5 });
  expect(traceFacts(search).pointerNames).toEqual(['lo', 'hi', 'mid']);
});
