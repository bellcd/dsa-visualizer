import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { trace } from '../trace/index.js';
import {
  CurrentLine,
  Pseudocode,
  Stats,
  StepSentence,
  Variables,
} from './step-panels.js';

const demoTrace = trace(demoSwapDef, { values: [5, 2, -8, 1, 12] });

test('Variables lists each var as a name and value', () => {
  const html = renderToStaticMarkup(
    <Variables trace={demoTrace} stepIndex={1} />,
  );
  expect(html).toContain(
    '<dl class="variables"><div><dt>held</dt><dd>-8</dd></div></dl>',
  );
});

test('Variables says none when there are no vars', () => {
  const html = renderToStaticMarkup(
    <Variables trace={demoTrace} stepIndex={0} />,
  );
  expect(html).toContain('<p class="panel-empty">none</p>');
});

test('Pseudocode highlights the line of the step', () => {
  const html = renderToStaticMarkup(
    <Pseudocode trace={demoTrace} stepIndex={2} />,
  );
  expect(html).toContain(
    '<li class="code-line current" aria-current="step"><code>swap a[0], a[1]</code></li>',
  );
  expect(html.split('code-line current').length - 1).toBe(1);
});

test('Pseudocode highlights no line before a line is set', () => {
  const html = renderToStaticMarkup(
    <Pseudocode trace={demoTrace} stepIndex={0} />,
  );
  expect(html).not.toContain('code-line current');
});

test('Pseudocode shows depth as a badge when the step has one', () => {
  const html = renderToStaticMarkup(
    <Pseudocode trace={demoTrace} stepIndex={3} />,
  );
  expect(html).toContain('<span class="depth-badge">depth 1</span>');
});

test('Pseudocode shows no depth badge when the step has none', () => {
  const html = renderToStaticMarkup(
    <Pseudocode trace={demoTrace} stepIndex={1} />,
  );
  expect(html).not.toContain('depth-badge');
});

test('CurrentLine shows only the line of the step, with its depth', () => {
  const html = renderToStaticMarkup(
    <CurrentLine trace={demoTrace} stepIndex={3} />,
  );
  expect(html).toBe(
    '<section class="panel current-line" aria-label="Current line"><code class="code-line current">compare a[2] with the held value</code><span class="depth-badge">depth 1</span></section>',
  );
});

test('Stats counts up to the shown step only', () => {
  const html = renderToStaticMarkup(<Stats trace={demoTrace} stepIndex={3} />);
  expect(html).toContain('<dt>compares</dt><dd>2</dd>');
  expect(html).toContain('<dt>swaps</dt><dd>1</dd>');
  expect(html).toContain('<dt>sets</dt><dd>0</dd>');
});

test('StepSentence says what happened in an aria-live region', () => {
  const html = renderToStaticMarkup(
    <StepSentence trace={demoTrace} stepIndex={2} />,
  );
  expect(html).toBe(
    '<p class="sentence" aria-live="polite">Swap a[0] and a[1].</p>',
  );
});

test('Pseudocode throws for a step index outside the trace', () => {
  expect(() =>
    renderToStaticMarkup(<Pseudocode trace={demoTrace} stepIndex={7} />),
  ).toThrow('Step 7 is out of range');
});
