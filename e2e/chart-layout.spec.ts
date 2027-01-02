import { expect, test } from '@playwright/test';
import { type AnyAlgorithmDef, registry } from '../src/algorithms/index.js';
import { type FormField, formFields } from '../src/trace/index.js';
import { textsFromInput } from '../src/ui/input-form.js';
import {
  type Box,
  DESKTOP,
  type DrawnStep,
  MIN_READABLE_PX,
  PHONE,
  PlayerPage,
} from './player-page.js';

// NOTE: a sort of the long array takes about a thousand steps.
test.describe.configure({ mode: 'parallel', timeout: 60 * 1000 });
test.use({ contextOptions: { reducedMotion: 'reduce' } });

// NOTE: the longest array charts are designed for; see "Readable size" in docs/trace-format.md.
const LONG_ARRAY_LENGTH = 24;

// NOTE: high and low values alternate so that sorts move them far, and targets are ones no search finds, so every walk is long.
function longValue(field: FormField): unknown {
  switch (field.kind) {
    case 'numberArray': {
      const values = Array.from({ length: LONG_ARRAY_LENGTH }, (_, index) =>
        index % 2 === 0
          ? Math.max(field.min, field.max - index)
          : Math.min(field.max, field.min + index),
      );
      return field.sorted ? values.toSorted((a, b) => a - b) : values;
    }
    case 'number':
      return field.min;
    case 'choice':
      return field.options[0];
  }
}

function casesOf(def: AnyAlgorithmDef) {
  const algorithm = def.name;
  const search = `?fixtures&alg=${def.id}`;
  const short = { title: algorithm, algorithm, search, minItems: 1 };
  const fields = formFields(def.input);
  const takesLongArray = fields.some(
    (field) =>
      field.kind === 'numberArray' && field.maxItems >= LONG_ARRAY_LENGTH,
  );
  if (!takesLongArray) return [short];
  const input = Object.fromEntries(
    fields.map((field) => [field.name, longValue(field)]),
  );
  const texts = JSON.stringify(textsFromInput(def.input, input));
  return [
    short,
    {
      title: `${algorithm} with ${LONG_ARRAY_LENGTH} items`,
      algorithm,
      search: `${search}&input=${encodeURIComponent(texts)}`,
      minItems: LONG_ARRAY_LENGTH,
    },
  ];
}

const TOLERANCE_PX = 0.5;
// NOTE: a text's box has room above and below its glyphs, which can touch a neighbor without looking wrong.
const BLANK_SHARE = 0.2;

function glyphs(label: Box): Box {
  const blank = (label.bottom - label.top) * BLANK_SHARE;
  return { ...label, top: label.top + blank, bottom: label.bottom - blank };
}

function overlap(a: Box, b: Box): boolean {
  const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return Math.min(across, down) > TOLERANCE_PX;
}

function leaves(drawing: Box, label: Box): boolean {
  return (
    Math.max(
      drawing.left - label.left,
      label.right - drawing.right,
      drawing.top - label.top,
      label.bottom - drawing.bottom,
    ) > TOLERANCE_PX
  );
}

function problemsOn(step: DrawnStep): string[] {
  const { drawing, labels, arrows, pointerCount, scrolling } = step;
  const shapes = [...labels.map(glyphs), ...arrows];
  return [
    ...(labels.length === 0 ? ['no labels are drawn'] : []),
    ...(arrows.length === pointerCount
      ? []
      : [`${pointerCount} pointers have ${arrows.length} arrows`]),
    ...labels.flatMap((label, index) =>
      shapes
        .slice(index + 1)
        .filter((shape) => overlap(glyphs(label), shape))
        .map((shape) => `${label.name} overlaps ${shape.name}`),
    ),
    ...labels
      .filter((label) => leaves(drawing, label))
      .map((label) => `${label.name} leaves the drawing`),
    ...labels
      .filter((label) => label.fontPx < MIN_READABLE_PX)
      .map((label) => `${label.name} is ${label.fontPx.toFixed(1)}px`),
    ...scrolling.map((name) => `the ${name} scrolls`),
  ];
}

function sizeOn({ drawing }: DrawnStep): string[] {
  const width = Math.round(drawing.right - drawing.left);
  const height = Math.round(drawing.bottom - drawing.top);
  return [`${width}×${height}`];
}

function firstSeen(
  steps: DrawnStep[],
  findingsOn: (step: DrawnStep) => string[],
): string[] {
  const seen = new Map<string, number>();
  for (const [index, step] of steps.entries()) {
    for (const finding of findingsOn(step)) {
      if (!seen.has(finding)) seen.set(finding, index + 1);
    }
  }
  return Array.from(seen, ([finding, number]) => `step ${number}: ${finding}`);
}

const cases = registry.flatMap((group) => group.defs).flatMap(casesOf);

for (const { title, algorithm, search, minItems } of cases) {
  test(`at 375×667 the chart is readable without scrolling on every step of ${title}`, async ({
    page,
  }) => {
    const player = new PlayerPage(page);
    await page.setViewportSize(PHONE);
    await player.open(search);
    await expect(
      player.chartBar({ algorithm, number: minItems }),
    ).toBeAttached();
    const steps = await player.walkChart();
    expect(firstSeen(steps, problemsOn)).toEqual([]);
  });

  test(`at 1280×800 the chart is readable without scrolling and keeps its size on every step of ${title}`, async ({
    page,
  }) => {
    const player = new PlayerPage(page);
    await page.setViewportSize(DESKTOP);
    await player.open(search);
    await expect(
      player.chartBar({ algorithm, number: minItems }),
    ).toBeAttached();
    const steps = await player.walkChart();
    expect(firstSeen(steps, problemsOn)).toEqual([]);
    expect(firstSeen(steps, sizeOn)).toHaveLength(1);
  });
}
