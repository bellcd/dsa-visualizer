import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { type Trace, trace } from '../trace/index.js';
import { renderStep } from './render-step.js';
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

test('renderStep reads only the shown step once the trace facts are computed', () => {
  const { proxied, reads } = countingTrace(
    trace(demoSwapDef, { values: [5, 2, -8, 1, 12] }),
  );
  renderToStaticMarkup(renderStep(proxied, 0));
  reads.length = 0;
  renderToStaticMarkup(renderStep(proxied, 3));
  expect(reads.sort()).toEqual(['3', 'length']);
});

test('traceFacts returns the same facts for the same trace object', () => {
  const source = trace(demoSwapDef, { values: [3, 1, 4, 1, 5] });
  expect(traceFacts(source)).toBe(traceFacts(source));
});

test('traceFacts keeps extents separate between different traces', () => {
  const tall = trace(demoSwapDef, { values: [100, 1, 2, 3, 4] });
  const short = trace(demoSwapDef, { values: [2, 1, 1, 1, 1] });
  traceFacts(tall);
  expect(traceFacts(short).extents.get('a')).toEqual([0, 2]);
});

test('renderStep scales a trace by its own extent after rendering a taller trace', () => {
  const tall = trace(demoSwapDef, { values: [100, 1, 2, 3, 4] });
  const short = trace(demoSwapDef, { values: [2, 1, 1, 1, 1] });
  renderToStaticMarkup(renderStep(tall, 0));
  const fresh = renderToStaticMarkup(renderStep(short, 0));
  const alone = renderToStaticMarkup(
    renderStep(trace(demoSwapDef, { values: [2, 1, 1, 1, 1] }), 0),
  );
  expect(fresh).toBe(alone);
});

test('traceFacts counts stats up to each step', () => {
  const source = trace(demoSwapDef, { values: [5, 2, -8, 1, 12] });
  const facts = traceFacts(source);
  const last = facts.statsThrough[source.steps.length - 1];
  expect(last).toEqual(source.stats);
  expect(facts.statsThrough[0]).toEqual({ compares: 0, swaps: 0, sets: 0 });
});
