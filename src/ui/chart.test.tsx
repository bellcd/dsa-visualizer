import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { bubbleSortEarlyExitDef } from '../algorithms/bubble-sort-early-exit.js';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { type Marks, trace } from '../trace/index.js';
import { Chart } from './chart.js';

const demoTrace = trace(demoSwapDef, { values: [5, 2, -8, 1, 12] });

function markupAt(index: number): string {
  return renderToStaticMarkup(
    <Chart trace={demoTrace} stepIndex={index} phone={false} />,
  );
}

test('Chart labels each bar with its value, in slot order', () => {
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

test('Chart scales a positive bar up from the baseline', () => {
  expect(markupAt(0)).toContain(
    '<rect class="bar-fill" x="34.8" y="146" width="50.4" height="50"></rect>',
  );
});

test('Chart hangs a negative bar below the baseline', () => {
  const html = markupAt(0);
  expect(html).toContain(
    '<rect class="bar-fill" x="178.8" y="196" width="50.4" height="80"></rect>',
  );
  expect(html).toContain(
    '<text class="bar-label" x="204" y="290" text-anchor="middle">-8</text>',
  );
});

test('Chart draws the baseline across the chart', () => {
  expect(markupAt(0)).toContain(
    '<line class="baseline" x1="24" x2="616" y1="196" y2="196"></line>',
  );
});

test('Chart numbers each slot under the array', () => {
  const html = markupAt(0);
  expect(html).toContain(
    '<text class="index-label" x="60" y="306" text-anchor="middle">0</text>',
  );
  expect(html).toContain(
    '<text class="index-label" x="132" y="306" text-anchor="middle">1</text>',
  );
});

test('Chart tracks items by id', () => {
  expect(markupAt(2)).toContain('<g class="bar swap" data-id="1">');
});

test('Chart draws a labeled arrow under each pointer item', () => {
  const html = markupAt(1);
  expect(html).toContain(
    '<g class="pointer pointer-0" data-pointer="i" data-at="0" data-x="60">',
  );
  expect(html).toContain(
    '<text class="pointer-label" x="60" y="340" text-anchor="middle">i</text>',
  );
  expect(html).toContain(
    '<text class="pointer-label" x="132" y="340" text-anchor="middle">j</text>',
  );
});

test('Chart colours each pointer by the order its name first appears in the trace', () => {
  expect(markupAt(1)).toContain(
    '<g class="pointer pointer-1" data-pointer="j" data-at="1" data-x="132">',
  );
});

function withPointerAt(at: number) {
  return {
    ...demoTrace,
    steps: demoTrace.steps.map((step) => ({
      ...step,
      marks: { ...step.marks, pointers: { i: { target: 'a', at } } },
    })),
  };
}

test('Chart draws a pointer one past the end in a slot outside the array, marked out of bounds', () => {
  const html = renderToStaticMarkup(
    <Chart trace={withPointerAt(5)} stepIndex={0} phone={false} />,
  );
  expect(html).toContain(
    '<g class="pointer pointer-0 out-of-bounds" data-pointer="i" data-at="5" data-x="396">',
  );
});

test('Chart draws a pointer before the start in a slot outside the array, marked out of bounds', () => {
  const html = renderToStaticMarkup(
    <Chart trace={withPointerAt(-1)} stepIndex={0} phone={false} />,
  );
  expect(html).toContain(
    '<g class="pointer pointer-0 out-of-bounds" data-pointer="i" data-at="-1" data-x="12">',
  );
});

function makeSixtyFourItems() {
  return Array.from({ length: 64 }, (_, index) => ({
    id: index,
    value: index + 1,
  }));
}

function withPointerAtOf64(at: number) {
  return {
    ...demoTrace,
    steps: demoTrace.steps.map((step) => ({
      ...step,
      state: { a: { kind: 'array' as const, items: makeSixtyFourItems() } },
      marks: { ...step.marks, pointers: { i: { target: 'a', at } } },
    })),
  };
}

test('Chart keeps a pointer one past the end of 64 items inside the viewBox', () => {
  const html = renderToStaticMarkup(
    <Chart trace={withPointerAtOf64(64)} stepIndex={0} phone={false} />,
  );
  expect(html).toContain(
    '<g class="pointer pointer-0 out-of-bounds" data-pointer="i" data-at="64" data-x="620.625">',
  );
});

test('Chart keeps a pointer before the start of 64 items inside the viewBox', () => {
  const html = renderToStaticMarkup(
    <Chart trace={withPointerAtOf64(-1)} stepIndex={0} phone={false} />,
  );
  expect(html).toContain(
    '<g class="pointer pointer-0 out-of-bounds" data-pointer="i" data-at="-1" data-x="19.375">',
  );
});

test('Chart does not mark an in-bounds pointer out of bounds', () => {
  const html = renderToStaticMarkup(
    <Chart trace={withPointerAt(4)} stepIndex={0} phone={false} />,
  );
  expect(html).not.toContain('out-of-bounds');
});

test('Chart stacks the labels of pointers on one item', () => {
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
  const html = renderToStaticMarkup(
    <Chart trace={stacked} stepIndex={0} phone={false} />,
  );
  expect(html).toContain(
    '<text class="pointer-label" x="276" y="340" text-anchor="middle">i</text>',
  );
  expect(html).toContain(
    '<text class="pointer-label" x="276" y="354" text-anchor="middle">j</text>',
  );
});

test('Chart on a desktop keeps its height when three pointers share one item', () => {
  const pointer = { target: 'a', at: 3 };
  const viewBox = 'viewBox="0 0 640 386"';
  expect(markupWithMarks({ marks: { pointers: {} }, phone: false })).toContain(
    viewBox,
  );
  expect(
    markupWithMarks({
      marks: { pointers: { i: pointer, j: pointer, k: pointer } },
      phone: false,
    }),
  ).toContain(viewBox);
});

test('Chart draws a band behind the bars for a range, with its label centered above it', () => {
  const html = markupAt(3);
  expect(html).toContain(
    '<rect class="range-band band-0" data-range="sorted" x="24" y="56" width="144" height="220"></rect>',
  );
  expect(html).toContain(
    '<text class="range-label band-0" data-range="sorted" x="96" y="52" text-anchor="middle">sorted</text>',
  );
  expect(html.indexOf('range-band')).toBeLessThan(html.indexOf('bar-fill'));
});

test('Chart tints each range by its name across the trace', () => {
  const twoRanges = {
    ...demoTrace,
    steps: demoTrace.steps.map((step) => ({
      ...step,
      marks: {
        ...step.marks,
        ranges: {
          right: { target: 'a', from: 3, to: 5 },
          left: { target: 'a', from: 0, to: 2 },
        },
      },
    })),
  };
  const html = renderToStaticMarkup(
    <Chart trace={twoRanges} stepIndex={0} phone={false} />,
  );
  expect(html).toContain(
    '<rect class="range-band band-0" data-range="left" x="24"',
  );
  expect(html).toContain(
    '<rect class="range-band band-1" data-range="right" x="240"',
  );
});

function withRanges(
  ranges: Record<string, { target: string; from: number; to: number }>,
  source = demoTrace,
) {
  const withMarks = {
    ...source,
    steps: source.steps.map((step) => ({
      ...step,
      marks: { ...step.marks, ranges },
    })),
  };
  return renderToStaticMarkup(
    <Chart trace={withMarks} stepIndex={0} phone={false} />,
  );
}

test('Chart draws an empty range at the start as a thin line with its label centered on it', () => {
  const html = withRanges({ none: { target: 'a', from: 0, to: 0 } });
  expect(html).toContain(
    '<rect class="range-band band-0 empty" data-range="none" x="22" y="56" width="4" height="220"></rect>',
  );
  expect(html).toContain(
    '<text class="range-label band-0" data-range="none" x="24" y="52" text-anchor="middle">none</text>',
  );
});

test('Chart draws an empty range at the end as a thin line with its label centered on it', () => {
  const html = withRanges({ none: { target: 'a', from: 5, to: 5 } });
  expect(html).toContain(
    '<rect class="range-band band-0 empty" data-range="none" x="382" y="56" width="4" height="220"></rect>',
  );
  expect(html).toContain(
    '<text class="range-label band-0" data-range="none" x="384" y="52" text-anchor="middle">none</text>',
  );
});

test('Chart draws an empty range line after the bands, on top of them', () => {
  const html = withRanges({
    none: { target: 'a', from: 2, to: 2 },
    all: { target: 'a', from: 0, to: 5 },
  });
  expect(html.indexOf('data-range="all"')).toBeLessThan(
    html.indexOf('data-range="none"'),
  );
});

test('Chart keeps a wide label inside the drawing next to the edge of a one-item array', () => {
  const html = withRanges(
    {
      unsorted: { target: 'a', from: 0, to: 0 },
      sorted: { target: 'a', from: 1, to: 1 },
    },
    trace(bubbleSortEarlyExitDef, { values: [5] }),
  );
  expect(html).toContain(
    '<text class="range-label band-1" data-range="unsorted" x="36" y="52" text-anchor="middle">unsorted</text>',
  );
  expect(html).toContain(
    '<text class="range-label band-0" data-range="sorted" x="96" y="36" text-anchor="middle">sorted</text>',
  );
});

test('Chart moves the second of two overlapping range labels up a row', () => {
  const html = withRanges({
    outer: { target: 'a', from: 0, to: 5 },
    inner: { target: 'a', from: 1, to: 4 },
  });
  expect(html).toContain(
    '<text class="range-label band-1" data-range="outer" x="204" y="52" text-anchor="middle">outer</text>',
  );
  expect(html).toContain(
    '<text class="range-label band-0" data-range="inner" x="204" y="36" text-anchor="middle">inner</text>',
  );
});

test('Chart fills a tagged bar and lists the tag in the legend', () => {
  const html = markupAt(3);
  expect(html).toContain('<g class="bar tag-0" data-id="4">');
  expect(html).toContain(
    '<g class="legend-entry" data-tag="visited"><rect class="legend-swatch tag-0"',
  );
});

test('Chart shows no legend entry when no tag is set', () => {
  expect(markupAt(0)).toContain(
    '<g class="legend" aria-label="Tag legend"></g>',
  );
});

test('Chart outlines both items of a compare', () => {
  const html = markupAt(1);
  expect(html).toContain('<g class="bar compare" data-id="0">');
  expect(html).toContain('<g class="bar compare" data-id="1">');
  expect(outlineX(html, 'compare', '143')).toBeCloseTo(31.8);
});

test('Chart outlines only the item of a compareValue', () => {
  const html = markupAt(3);
  expect(html).toContain('<g class="bar compare" data-id="2">');
  expect(html.split('outline compare').length - 1).toBe(1);
});

test('Chart emphasizes both items of a swap', () => {
  const html = markupAt(2);
  expect(outlineX(html, 'swap', '173')).toBeCloseTo(31.8);
  expect(html.split('outline swap').length - 1).toBe(2);
});

test('Chart flashes the item of a set', () => {
  const html = markupAt(5);
  expect(html).toContain('<g class="bar set"');
  expect(html.split('outline set').length - 1).toBe(1);
});

test('Chart throws for a step index outside the trace', () => {
  expect(() =>
    renderToStaticMarkup(
      <Chart trace={demoTrace} stepIndex={7} phone={false} />,
    ),
  ).toThrow('Step 7 is out of range');
});

function outlineX(html: string, kind: string, y: string): number {
  const match = html.match(
    new RegExp(`<rect class="outline ${kind}" x="([^"]+)" y="${y}"`),
  );
  return Number(match?.[1]);
}

function markupWithMarks(params: { marks: Partial<Marks>; phone: boolean }) {
  const { marks, phone } = params;
  const withMarks = {
    ...demoTrace,
    steps: demoTrace.steps.map((step) => ({
      ...step,
      marks: { ...step.marks, ...marks },
    })),
  };
  return renderToStaticMarkup(
    <Chart trace={withMarks} stepIndex={0} phone={phone} />,
  );
}

function textY(html: string, className: string, content: string): number {
  const [, ...texts] = html.split(`<text class="${className}"`);
  for (const text of texts) {
    const [markup = ''] = text.split('</text>');
    if (!markup.endsWith(`>${content}`)) continue;
    const yStart = markup.indexOf(' y="') + ' y="'.length;
    return Number(markup.slice(yStart, markup.indexOf('"', yStart)));
  }
  throw new Error(`No ${className} ${content}`);
}

const PHONE_FONT_SIZE = 22;
const LINE_HEIGHT_RATIO = 1.2;

test('Chart on a phone leaves a negative value label room above the index below it', () => {
  const html = markupWithMarks({ marks: {}, phone: true });
  const gap = textY(html, 'index-label', '2') - textY(html, 'bar-label', '-8');
  expect(gap).toBeGreaterThanOrEqual(PHONE_FONT_SIZE * LINE_HEIGHT_RATIO);
});

test('Chart on a phone leaves a full line between the labels of pointers on one item', () => {
  const html = markupWithMarks({
    marks: {
      pointers: { i: { target: 'a', at: 3 }, j: { target: 'a', at: 3 } },
    },
    phone: true,
  });
  const gap =
    textY(html, 'pointer-label', 'j') - textY(html, 'pointer-label', 'i');
  expect(gap).toBeGreaterThanOrEqual(PHONE_FONT_SIZE * LINE_HEIGHT_RATIO);
});

test('Chart on a phone moves a pointer label that would touch its neighbour to a second row', () => {
  const html = markupWithMarks({
    marks: {
      pointers: { left: { target: 'a', at: 0 }, right: { target: 'a', at: 1 } },
    },
    phone: true,
  });
  const gap =
    textY(html, 'pointer-label', 'right') -
    textY(html, 'pointer-label', 'left');
  expect(gap).toBeGreaterThanOrEqual(PHONE_FONT_SIZE * LINE_HEIGHT_RATIO);
});

test('Chart on a desktop keeps neighbouring pointer labels that fit on one row', () => {
  const html = markupWithMarks({
    marks: {
      pointers: { i: { target: 'a', at: 0 }, j: { target: 'a', at: 1 } },
    },
    phone: false,
  });
  expect(textY(html, 'pointer-label', 'j')).toBe(
    textY(html, 'pointer-label', 'i'),
  );
});

test('Chart on a phone spaces legend entries wider and draws the swatch larger', () => {
  const html = markupWithMarks({
    marks: {
      tags: {
        a: [
          { target: 'a', at: 0, tag: 'visited' },
          { target: 'a', at: 1, tag: 'swapped' },
        ],
      },
    },
    phone: true,
  });
  expect(html).toContain(
    '<rect class="legend-swatch tag-0" x="24" y="317.61904761904765" width="22" height="22">',
  );
  expect(html).toContain(
    '<rect class="legend-swatch tag-1" x="168.57142857142856" y="317.61904761904765" width="22" height="22">',
  );
});

test('Chart on a phone scales the range label row to the larger text', () => {
  const html = markupWithMarks({
    marks: { ranges: { none: { target: 'a', from: 0, to: 0 } } },
    phone: true,
  });
  expect(html).toContain(
    '<text class="range-label band-0" data-range="none" x="29.142857142857142" y="77.14285714285714" text-anchor="middle">none</text>',
  );
});

test('Chart on a phone labels the value and index of every 4th of 64 items', () => {
  const html = renderToStaticMarkup(
    <Chart trace={withPointerAtOf64(0)} stepIndex={0} phone={true} />,
  );
  expect(html.split('class="bar-label"').length - 1).toBe(16);
  expect(html.split('class="index-label"').length - 1).toBe(16);
});

test('Chart on a desktop labels the value and index of all 64 items', () => {
  const html = renderToStaticMarkup(
    <Chart trace={withPointerAtOf64(0)} stepIndex={0} phone={false} />,
  );
  expect(html.split('class="bar-label"').length - 1).toBe(64);
  expect(html.split('class="index-label"').length - 1).toBe(64);
});
