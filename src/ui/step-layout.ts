import {
  type Item,
  type Step,
  statsAfterStep,
  type Trace,
} from '../trace/index.js';
import type { TraceFacts } from './trace-facts.js';

export const WIDTH = 640;
export const PADDING = 24;
export const RANGE_LABEL_HEIGHT = 16;
export const RANGE_LABEL_ROWS = 3;
const RANGE_LABEL_CHAR_WIDTH = 8;
const RANGE_LABEL_GAP = 8;
const LABEL_MARGIN = 4;
export const ARROW_HEIGHT = 20;
export const ARROW_HALF_WIDTH = 6;
export const ROW_HEIGHT = 20;
const INDEX_ROW_HEIGHT = 34;
const MAX_SLOT_WIDTH = 72;
const BAR_SCALE_HEIGHT = 120;

export type ArrayLayout = {
  name: string;
  items: Item[];
  slotWidth: number;
  barWidth: number;
  baselineY: number;
  top: number;
  height: number;
  indexY: number;
  arrowY: number;
  scale: number;
};

type StepLayout = {
  arrays: ArrayLayout[];
  legendY: number;
  varsY: number;
  noteY: number;
  statsY: number;
  codeY: number;
  height: number;
  vars: Array<[string, string]>;
  stats: Array<[string, string]>;
};

type BarGeometry = {
  x: number;
  y: number;
  height: number;
  negative: boolean;
};

export function slotX(layout: ArrayLayout, index: number): number {
  return PADDING + index * layout.slotWidth;
}

function clampLabelCenter(center: number, halfWidth: number): number {
  return Math.min(
    Math.max(center, LABEL_MARGIN + halfWidth),
    WIDTH - LABEL_MARGIN - halfWidth,
  );
}

type RangeLabelPlacement = { label: string; x: number; row: number };

export function placeRangeLabels(
  layout: ArrayLayout,
  ranges: Array<{ label: string; from: number; to: number }>,
): RangeLabelPlacement[] {
  const taken: Array<Array<[number, number]>> = Array.from(
    { length: RANGE_LABEL_ROWS },
    () => [],
  );
  return ranges.map(({ label, from, to }) => {
    const halfWidth = (label.length * RANGE_LABEL_CHAR_WIDTH) / 2;
    const center =
      to <= from
        ? slotX(layout, from)
        : (slotX(layout, from) + slotX(layout, to)) / 2;
    const x = clampLabelCenter(center, halfWidth);
    const start = x - halfWidth - RANGE_LABEL_GAP / 2;
    const end = x + halfWidth + RANGE_LABEL_GAP / 2;
    const free = taken.findIndex((row) =>
      row.every(
        ([otherStart, otherEnd]) => end <= otherStart || otherEnd <= start,
      ),
    );
    const row = free === -1 ? RANGE_LABEL_ROWS - 1 : free;
    taken[row]?.push([start, end]);
    return { label, x, row };
  });
}

const ARROW_STROKE_ALLOWANCE = 6;
const MAX_OFF_END_OFFSET = PADDING - ARROW_HALF_WIDTH - ARROW_STROKE_ALLOWANCE;
// NOTE: matches the font size of `svg.step` in theme.css; bold text averages about 0.65em a character.
const LABEL_FONT_SIZE = 14;
const POINTER_LABEL_CHAR_WIDTH = LABEL_FONT_SIZE * 0.65;

export function isOffEnd(layout: ArrayLayout, index: number): boolean {
  return index < 0 || index >= layout.items.length;
}

export function pointerX(layout: ArrayLayout, index: number): number {
  const offEndOffset = Math.min(layout.slotWidth / 2, MAX_OFF_END_OFFSET);
  if (index < 0) return PADDING - offEndOffset;
  if (index >= layout.items.length) {
    return slotX(layout, layout.items.length) + offEndOffset;
  }
  return slotX(layout, index) + layout.slotWidth / 2;
}

export function pointerLabelX(
  layout: ArrayLayout,
  index: number,
  label: string,
): number {
  const halfWidth = (label.length * POINTER_LABEL_CHAR_WIDTH) / 2;
  return clampLabelCenter(pointerX(layout, index), halfWidth);
}

export function barGeometry(
  layout: ArrayLayout,
  item: Item,
  index: number,
): BarGeometry {
  const height = Math.abs(item.value) * layout.scale;
  const negative = item.value < 0;
  const x = slotX(layout, index) + (layout.slotWidth - layout.barWidth) / 2;
  const y = negative ? layout.baselineY : layout.baselineY - height;
  return { x, y, height, negative };
}

function layoutArray(params: {
  extent: [number, number];
  name: string;
  items: Item[];
  top: number;
}): ArrayLayout {
  const { extent, name, items, top } = params;
  const [low, high] = extent;
  const largest = Math.max(Math.abs(low), high, 1);
  const scale = BAR_SCALE_HEIGHT / largest;
  const slotWidth = Math.min(
    MAX_SLOT_WIDTH,
    (WIDTH - 2 * PADDING) / Math.max(items.length, 1),
  );
  const chartTop = top + RANGE_LABEL_HEIGHT * RANGE_LABEL_ROWS + ROW_HEIGHT;
  const baselineY = chartTop + high * scale;
  const height =
    RANGE_LABEL_HEIGHT * RANGE_LABEL_ROWS + ROW_HEIGHT + (high - low) * scale;
  return {
    name,
    items,
    slotWidth,
    barWidth: slotWidth * 0.7,
    baselineY,
    top,
    height,
    indexY: top + height + INDEX_ROW_HEIGHT - 4,
    arrowY: top + height + INDEX_ROW_HEIGHT + 4,
    scale,
  };
}

export function layoutStep(params: {
  trace: Trace;
  step: Step;
  stepIndex: number;
  facts: TraceFacts;
}): StepLayout {
  const { trace, step, stepIndex, facts } = params;
  let y = 8;
  const arrays: ArrayLayout[] = [];
  for (const [name, structure] of Object.entries(step.state)) {
    if (structure.kind !== 'array') continue;
    const layout = layoutArray({
      extent: facts.extents.get(name) ?? [0, 0],
      name,
      items: structure.items,
      top: y,
    });
    arrays.push(layout);
    y += layout.height + INDEX_ROW_HEIGHT + ARROW_HEIGHT * 2 + 16;
  }
  const legendY = y;
  y += 28;
  const varsY = y;
  const vars = Object.entries(step.marks.vars).map(
    ([key, value]): [string, string] => [key, String(value)],
  );
  y += ROW_HEIGHT * (Math.max(vars.length, 1) + 1) + 8;
  const noteY = y;
  y += ROW_HEIGHT * 2 + 8;
  const statsY = y;
  const counts = statsAfterStep(trace, stepIndex);
  const stats = Object.keys(trace.stats).map((name): [string, string] => [
    name,
    String(counts[name] ?? 0),
  ]);
  y += ROW_HEIGHT * (Math.max(stats.length, 1) + 1) + 8;
  const codeY = y;
  const height = codeY + ROW_HEIGHT * (trace.algorithm.pseudocode.length + 1);
  return { arrays, legendY, varsY, noteY, statsY, codeY, height, vars, stats };
}
