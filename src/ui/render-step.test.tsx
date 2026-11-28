import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { trace } from '../trace/index.js';
import { renderStep } from './render-step.js';

const demoTrace = trace(demoSwapDef, { values: [5, 2, -8, 1, 12] });

function markupAt(index: number): string {
  return renderToStaticMarkup(renderStep(demoTrace, index));
}

test('renderStep labels each bar with its value, in slot order', () => {
  const html = markupAt(0);
  expect(html).toContain(
    '<text class="bar-label" x="60" y="142" text-anchor="middle">5</text>',
  );
  expect(html).toContain(
    '<text class="bar-label" x="132" y="172" text-anchor="middle">2</text>',
  );
  expect(html).toContain(
    '<text class="bar-label" x="348" y="72" text-anchor="middle">12</text>',
  );
});

test('renderStep scales a positive bar up from the baseline', () => {
  expect(markupAt(0)).toContain(
    '<rect class="bar-fill" x="34.8" y="146" width="50.4" height="50"></rect>',
  );
});

test('renderStep hangs a negative bar below the baseline', () => {
  const html = markupAt(0);
  expect(html).toContain(
    '<rect class="bar-fill" x="178.8" y="196" width="50.4" height="80"></rect>',
  );
  expect(html).toContain(
    '<text class="bar-label" x="204" y="290" text-anchor="middle">-8</text>',
  );
});

test('renderStep draws the baseline across the chart', () => {
  expect(markupAt(0)).toContain(
    '<line class="baseline" x1="24" x2="616" y1="196" y2="196"></line>',
  );
});

test('renderStep tracks items by id', () => {
  expect(markupAt(2)).toContain('<g class="bar swap" data-id="1">');
});

test('renderStep draws a labeled arrow under each pointer item', () => {
  const html = markupAt(1);
  expect(html).toContain('<g class="pointer" data-at="0">');
  expect(html).toContain(
    '<text class="pointer-label" x="60" y="306" text-anchor="middle">i</text>',
  );
  expect(html).toContain(
    '<text class="pointer-label" x="132" y="306" text-anchor="middle">j</text>',
  );
});

test('renderStep joins the labels of pointers on one item', () => {
  const stacked = {
    ...demoTrace,
    steps: demoTrace.steps.map((step) => ({
      ...step,
      marks: {
        ...step.marks,
        pointers: {
          i: { target: 'a', at: 3 },
          j: { target: 'a', at: 3 },
        },
      },
    })),
  };
  const html = renderToStaticMarkup(renderStep(stacked, 0));
  expect(html).toContain('>i, j</text>');
});

test('renderStep draws a labeled band behind the bars for a range', () => {
  const html = markupAt(3);
  expect(html).toContain(
    '<rect class="range-band" x="24" y="8" width="144" height="268"></rect>',
  );
  expect(html).toContain(
    '<text class="range-label" x="28" y="20">sorted</text>',
  );
  expect(html.indexOf('range-band')).toBeLessThan(html.indexOf('bar-fill'));
});

test('renderStep omits an empty range', () => {
  const empty = {
    ...demoTrace,
    steps: demoTrace.steps.map((step) => ({
      ...step,
      marks: {
        ...step.marks,
        ranges: { none: { target: 'a', from: 2, to: 2 } },
      },
    })),
  };
  expect(renderToStaticMarkup(renderStep(empty, 0))).not.toContain(
    'range-band',
  );
});

test('renderStep fills a tagged bar and lists the tag in the legend', () => {
  const html = markupAt(3);
  expect(html).toContain('<g class="bar tag-0" data-id="4">');
  expect(html).toContain(
    '<g class="legend-entry" data-tag="visited"><rect class="legend-swatch tag-0"',
  );
});

test('renderStep shows no legend entry when no tag is set', () => {
  expect(markupAt(0)).toContain(
    '<g class="legend" aria-label="Tag legend"></g>',
  );
});

test('renderStep outlines both items of a compare', () => {
  const html = markupAt(1);
  expect(html).toContain('<g class="bar compare" data-id="0">');
  expect(html).toContain('<g class="bar compare" data-id="1">');
  expect(outlineX(html, 'compare', '143')).toBeCloseTo(31.8);
});

test('renderStep outlines only the item of a compareValue', () => {
  const html = markupAt(3);
  expect(html).toContain('<g class="bar compare" data-id="2">');
  expect(html.split('outline compare').length - 1).toBe(1);
});

test('renderStep emphasizes both items of a swap', () => {
  const html = markupAt(2);
  expect(outlineX(html, 'swap', '173')).toBeCloseTo(31.8);
  expect(html.split('outline swap').length - 1).toBe(2);
});

test('renderStep flashes the item of a set', () => {
  const html = markupAt(5);
  expect(html).toContain('<g class="bar set"');
  expect(html.split('outline set').length - 1).toBe(1);
});

test('renderStep lists vars as key and value', () => {
  expect(markupAt(1)).toContain(
    '<g class="panel" data-panel="Variables"><text class="panel-title" x="24" y="360">Variables</text><text class="panel-row" x="24" y="380">held: -8</text></g>',
  );
});

test('renderStep says none when there are no vars', () => {
  expect(markupAt(0)).toContain(
    '<text class="panel-empty" x="24" y="380">none</text>',
  );
});

test('renderStep puts the note in an aria-live region', () => {
  expect(markupAt(1)).toContain(
    '<g aria-live="polite" class="note"><text class="panel-row" x="24" y="428">compare the first two</text></g>',
  );
});

test('renderStep leaves the note region empty when a step has no note', () => {
  expect(markupAt(2)).toContain(
    '<g aria-live="polite" class="note"><text class="panel-row" x="24" y="428"></text></g>',
  );
});

test('renderStep highlights the pseudocode line of the step', () => {
  const html = markupAt(2);
  expect(html).toContain('<g class="code-line current" aria-current="step">');
  expect(html.split('code-line current').length - 1).toBe(1);
  expect(html).toContain('>swap a[0], a[1]</text>');
});

test('renderStep highlights no pseudocode line before a line is set', () => {
  expect(markupAt(0)).not.toContain('code-line current');
});

test('renderStep shows depth as a badge when the step has one', () => {
  expect(markupAt(3)).toContain('>depth 1</text>');
});

test('renderStep shows no depth badge when the step has none', () => {
  expect(markupAt(1)).not.toContain('depth-badge');
});

test('renderStep counts stats up to the shown step only', () => {
  const html = markupAt(3);
  expect(html).toContain('>compares: 2</text>');
  expect(html).toContain('>swaps: 1</text>');
  expect(html).toContain('>sets: 0</text>');
});

test('renderStep throws for a step index outside the trace', () => {
  expect(() => renderToStaticMarkup(renderStep(demoTrace, 7))).toThrow(
    'Step 7 is out of range',
  );
});

function outlineX(html: string, kind: string, y: string): number {
  const match = html.match(
    new RegExp(`<rect class="outline ${kind}" x="([^"]+)" y="${y}"`),
  );
  return Number(match?.[1]);
}
