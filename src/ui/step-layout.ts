import type { Item, Marks, Step } from '../trace/index.js';
import type { TraceFacts } from './trace-facts.js';

export const WIDTH = 640;
export const PADDING = 24;
const ARROW_HALF_WIDTH = 6;
const RANGE_LABEL_HEIGHT = 16;
const RANGE_LABEL_ROWS = 3;
const RANGE_LABEL_CHAR_WIDTH = 8;
const RANGE_LABEL_GAP = 8;
const LABEL_MARGIN = 4;
const ARROW_HEIGHT = 20;
const ARROW_DRAWN_HEIGHT = 10;
const POINTER_LABEL_GAP = 6;
const BAR_LABEL_GAP = 4;
const NEGATIVE_BAR_LABEL_DROP = 14;
const LEGEND_HEIGHT = 20;
const LEGEND_MIN_PITCH = 120;
const LEGEND_LABEL_OFFSET = 20;
const LEGEND_ENTRY_GAP = 16;
const LEGEND_SWATCH_SIZE = 14;
const LEGEND_LABEL_BASELINE = 12;
const POINTER_ROWS_IN_BLOCK = 2;
const POINTER_BLOCK_HEIGHT = ARROW_HEIGHT * 2 + 16;
const ROW_HEIGHT = 20;
const INDEX_ROW_HEIGHT = 34;
const MAX_SLOT_WIDTH = 72;
// NOTE: matches the font size of `svg.step` in theme.css; bold text averages about 0.65em a character.
const LABEL_FONT_SIZE = 14;
const PHONE_FONT_SIZE = 22;

type Metrics = {
  textScale: number;
  barScaleHeight: number;
  pointerLine: number;
  indexClearance: number;
  reservedPointerRows: number;
  alwaysReserveLegend: boolean;
  phone: boolean;
};
// NOTE: the phone's chart is short, so it gives up bar height and unused rows to keep its larger text readable.
function metricsFor(phone: boolean): Metrics {
  if (phone) {
    return {
      textScale: PHONE_FONT_SIZE / LABEL_FONT_SIZE,
      barScaleHeight: 50,
      pointerLine: 27,
      indexClearance: 5,
      reservedPointerRows: 1,
      alwaysReserveLegend: false,
      phone: true,
    };
  }
  return {
    textScale: 1,
    barScaleHeight: 120,
    pointerLine: 14,
    indexClearance: 0,
    reservedPointerRows: POINTER_ROWS_IN_BLOCK,
    alwaysReserveLegend: true,
    phone: false,
  };
}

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
  textScale: number;
  pointerLine: number;
  packPointerRows: boolean;
  valueLabelStride: number;
};

type StepLayout = {
  arrays: ArrayLayout[];
  legendY: number;
  height: number;
  textScale: number;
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

function firstFreeRow(
  rows: Array<Array<[number, number]>>,
  span: [number, number],
): number {
  const [start, end] = span;
  const free = rows.findIndex((row) =>
    row.every(
      ([otherStart, otherEnd]) => end <= otherStart || otherEnd <= start,
    ),
  );
  return free === -1 ? rows.length - 1 : free;
}

export function rangeLabelBlockHeight(layout: ArrayLayout): number {
  return RANGE_LABEL_HEIGHT * RANGE_LABEL_ROWS * layout.textScale;
}

export function rangeLabelY(layout: ArrayLayout, row: number): number {
  return (
    layout.top +
    rangeLabelBlockHeight(layout) -
    (RANGE_LABEL_HEIGHT * row + 4) * layout.textScale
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
  const { textScale } = layout;
  return ranges.map(({ label, from, to }) => {
    const halfWidth = (label.length * RANGE_LABEL_CHAR_WIDTH * textScale) / 2;
    const center =
      to <= from
        ? slotX(layout, from)
        : (slotX(layout, from) + slotX(layout, to)) / 2;
    const x = clampLabelCenter(center, halfWidth);
    const gap = (RANGE_LABEL_GAP * textScale) / 2;
    const span: [number, number] = [x - halfWidth - gap, x + halfWidth + gap];
    const row = firstFreeRow(taken, span);
    const rowSpans = taken[row];
    if (rowSpans === undefined) throw new Error(`No range row ${row}`);
    rowSpans.push(span);
    return { label, x, row };
  });
}

const ARROW_STROKE_ALLOWANCE = 6;
const MAX_OFF_END_OFFSET = PADDING - ARROW_HALF_WIDTH - ARROW_STROKE_ALLOWANCE;
const POINTER_LABEL_CHAR_WIDTH = LABEL_FONT_SIZE * 0.65;
const POINTER_LABEL_SPACING = 8;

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
  const halfWidth =
    (label.length * POINTER_LABEL_CHAR_WIDTH * layout.textScale) / 2;
  return clampLabelCenter(pointerX(layout, index), halfWidth);
}

type PointerPlacement = {
  label: string;
  index: number;
  x: number;
  row: number;
};

export function placePointers(
  layout: ArrayLayout,
  marks: Marks,
): PointerPlacement[] {
  const taken: Array<Array<[number, number]>> = [];
  const sharingSlot = new Map<number, number>();
  const { textScale } = layout;
  return Object.entries(marks.pointers).flatMap(([label, pointer]) => {
    if (pointer.target !== layout.name || typeof pointer.at !== 'number') {
      return [];
    }
    const index = pointer.at;
    const x = pointerLabelX(layout, index, label);
    if (!layout.packPointerRows) {
      const stack = sharingSlot.get(index) ?? 0;
      sharingSlot.set(index, stack + 1);
      return [{ label, index, x, row: stack }];
    }
    const halfWidth =
      (label.length * POINTER_LABEL_CHAR_WIDTH * textScale) / 2 +
      (POINTER_LABEL_SPACING * textScale) / 2;
    const span: [number, number] = [x - halfWidth, x + halfWidth];
    const row = taken.findIndex((spans) =>
      spans.every(([start, end]) => span[1] <= start || end <= span[0]),
    );
    if (row === -1) {
      taken.push([span]);
      return [{ label, index, x, row: taken.length - 1 }];
    }
    const rowSpans = taken[row];
    if (rowSpans === undefined) throw new Error(`No pointer row ${row}`);
    rowSpans.push(span);
    return [{ label, index, x, row }];
  });
}

export function pointerLabelY(layout: ArrayLayout, row: number): number {
  return (
    layout.arrowY +
    (ARROW_HEIGHT + POINTER_LABEL_GAP) * layout.textScale +
    row * layout.pointerLine
  );
}

export function arrowPoints(layout: ArrayLayout, centerX: number): string {
  const tipY = layout.arrowY;
  const baseY = tipY + ARROW_DRAWN_HEIGHT * layout.textScale;
  return `${centerX},${tipY} ${centerX - ARROW_HALF_WIDTH},${baseY} ${centerX + ARROW_HALF_WIDTH},${baseY}`;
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

export function barLabelY(layout: ArrayLayout, bar: BarGeometry): number {
  return bar.negative
    ? bar.y + bar.height + NEGATIVE_BAR_LABEL_DROP * layout.textScale
    : bar.y - BAR_LABEL_GAP * layout.textScale;
}

type LegendLayout = {
  swatchSize: number;
  labelOffset: number;
  labelBaseline: number;
  entryXs: number[];
};

export function layoutLegend(params: {
  tags: string[];
  textScale: number;
}): LegendLayout {
  const { tags, textScale } = params;
  let x = PADDING;
  const entryXs = tags.map((tag) => {
    const entryX = x;
    const labelWidth = tag.length * RANGE_LABEL_CHAR_WIDTH * textScale;
    const needed =
      (LEGEND_LABEL_OFFSET + LEGEND_ENTRY_GAP) * textScale + labelWidth;
    x += Math.max(LEGEND_MIN_PITCH, needed);
    return entryX;
  });
  return {
    swatchSize: LEGEND_SWATCH_SIZE * textScale,
    labelOffset: LEGEND_LABEL_OFFSET * textScale,
    labelBaseline: LEGEND_LABEL_BASELINE * textScale,
    entryXs,
  };
}

function layoutArray(params: {
  extent: [number, number];
  name: string;
  items: Item[];
  top: number;
  metrics: Metrics;
}): ArrayLayout {
  const { extent, name, items, top, metrics } = params;
  const { textScale, barScaleHeight, pointerLine, indexClearance, phone } =
    metrics;
  const [low, high] = extent;
  const largest = Math.max(Math.abs(low), high, 1);
  const scale = barScaleHeight / largest;
  const slotWidth = Math.min(
    MAX_SLOT_WIDTH,
    (WIDTH - 2 * PADDING) / Math.max(items.length, 1),
  );
  const widestValue = Math.max(
    ...items.map((item) => String(item.value).length),
    1,
  );
  const valueLabelWidth =
    widestValue * RANGE_LABEL_CHAR_WIDTH * textScale + LABEL_MARGIN;
  const valueLabelStride = phone ? Math.ceil(valueLabelWidth / slotWidth) : 1;
  const labelBlock = RANGE_LABEL_HEIGHT * RANGE_LABEL_ROWS * textScale;
  const chartTop = top + labelBlock + ROW_HEIGHT * textScale;
  const baselineY = chartTop + high * scale;
  const height = labelBlock + ROW_HEIGHT * textScale + (high - low) * scale;
  return {
    name,
    items,
    slotWidth,
    barWidth: slotWidth * 0.7,
    baselineY,
    top,
    height,
    indexY: top + height + (INDEX_ROW_HEIGHT - 4) * textScale + indexClearance,
    arrowY: top + height + (INDEX_ROW_HEIGHT + 4) * textScale + indexClearance,
    scale,
    textScale,
    pointerLine,
    packPointerRows: phone,
    valueLabelStride,
  };
}

export function layoutStep(params: {
  step: Step;
  facts: TraceFacts;
  phone: boolean;
}): StepLayout {
  const { step, facts, phone } = params;
  const metrics = metricsFor(phone);
  const { textScale } = metrics;
  let y = 8;
  const arrays: ArrayLayout[] = [];
  for (const [name, structure] of Object.entries(step.state)) {
    if (structure.kind !== 'array') continue;
    const layout = layoutArray({
      extent: facts.extents.get(name) ?? [0, 0],
      name,
      items: structure.items,
      top: y,
      metrics,
    });
    arrays.push(layout);
    const pointerRows = Math.max(
      metrics.reservedPointerRows,
      ...placePointers(layout, step.marks).map((p) => p.row + 1),
    );
    y +=
      layout.height +
      (INDEX_ROW_HEIGHT * textScale + metrics.indexClearance) +
      POINTER_BLOCK_HEIGHT * textScale +
      (pointerRows - POINTER_ROWS_IN_BLOCK) * metrics.pointerLine;
  }
  const legendY = y;
  const hasLegend = metrics.alwaysReserveLegend || facts.tagNames.length > 0;
  const legendHeight = hasLegend ? LEGEND_HEIGHT * textScale : 0;
  return {
    arrays,
    legendY,
    height: legendY + legendHeight,
    textScale,
  };
}
