import type { Item, Marks, Operation, Step, Trace } from '../trace/index.js';
import { statKey } from '../trace/operations.js';

const WIDTH = 640;
const PADDING = 24;
const MAX_SLOT_WIDTH = 72;
const BAR_SCALE_HEIGHT = 120;
const RANGE_LABEL_HEIGHT = 16;
const ARROW_HEIGHT = 20;
const ROW_HEIGHT = 20;
const TAG_PALETTE_SIZE = 6;

type ArrayLayout = {
  name: string;
  items: Item[];
  slotWidth: number;
  barWidth: number;
  baselineY: number;
  top: number;
  height: number;
  scale: number;
};

type Highlight = { index: number; kind: 'compare' | 'swap' | 'set' };

function highlightsFor(operation: Operation, name: string): Highlight[] {
  if (operation.op === 'compare' && operation.target === name) {
    return [
      { index: operation.i, kind: 'compare' },
      { index: operation.j, kind: 'compare' },
    ];
  }
  if (operation.op === 'compareValue' && operation.target === name) {
    return [{ index: operation.i, kind: 'compare' }];
  }
  if (operation.op === 'swap' && operation.target === name) {
    return [
      { index: operation.i, kind: 'swap' },
      { index: operation.j, kind: 'swap' },
    ];
  }
  if (operation.op === 'set' && operation.target === name) {
    return [{ index: operation.i, kind: 'set' }];
  }
  return [];
}

function tagNames(trace: Trace): string[] {
  const names = new Set<string>();
  for (const step of trace.steps) {
    for (const entries of Object.values(step.marks.tags)) {
      for (const entry of entries) names.add(entry.tag);
    }
  }
  return [...names].sort();
}

function tagClass(allTags: string[], tag: string): string {
  return `tag-${allTags.indexOf(tag) % TAG_PALETTE_SIZE}`;
}

function valueExtent(trace: Trace, name: string): [number, number] {
  let high = 0;
  let low = 0;
  for (const step of trace.steps) {
    const structure = step.state[name];
    if (structure?.kind !== 'array') continue;
    for (const item of structure.items) {
      high = Math.max(high, item.value);
      low = Math.min(low, item.value);
    }
  }
  return [low, high];
}

function layoutArray(params: {
  trace: Trace;
  name: string;
  items: Item[];
  top: number;
}): ArrayLayout {
  const { trace, name, items, top } = params;
  const [low, high] = valueExtent(trace, name);
  const largest = Math.max(Math.abs(low), high, 1);
  const scale = BAR_SCALE_HEIGHT / largest;
  const slotWidth = Math.min(
    MAX_SLOT_WIDTH,
    (WIDTH - 2 * PADDING) / Math.max(items.length, 1),
  );
  const chartTop = top + RANGE_LABEL_HEIGHT * 3 + ROW_HEIGHT;
  const baselineY = chartTop + high * scale;
  const height = RANGE_LABEL_HEIGHT * 3 + ROW_HEIGHT + (high - low) * scale;
  return {
    name,
    items,
    slotWidth,
    barWidth: slotWidth * 0.7,
    baselineY,
    top,
    height,
    scale,
  };
}

function slotX(layout: ArrayLayout, index: number): number {
  return PADDING + index * layout.slotWidth;
}

function Ranges(props: { layout: ArrayLayout; marks: Marks }) {
  const { layout, marks } = props;
  const ranges = Object.entries(marks.ranges).filter(
    ([, range]) => range.target === layout.name && range.to > range.from,
  );
  return (
    <g className="ranges">
      {ranges.map(([label, range], row) => (
        <g key={label} className="range" data-range={label}>
          <rect
            className="range-band"
            x={slotX(layout, range.from)}
            y={layout.top}
            width={(range.to - range.from) * layout.slotWidth}
            height={layout.height}
          />
          <text
            className="range-label"
            x={slotX(layout, range.from) + 4}
            y={layout.top + RANGE_LABEL_HEIGHT * (row + 1) - 4}
          >
            {label}
          </text>
        </g>
      ))}
    </g>
  );
}

function Bars(props: { layout: ArrayLayout; step: Step; allTags: string[] }) {
  const { layout, step, allTags } = props;
  const highlights = highlightsFor(step.operation, layout.name);
  return (
    <g className="bars">
      {layout.items.map((item, index) => {
        const tag = Object.values(step.marks.tags)
          .flat()
          .find((entry) => entry.target === layout.name && entry.at === index);
        const barHeight = Math.abs(item.value) * layout.scale;
        const negative = item.value < 0;
        const x =
          slotX(layout, index) + (layout.slotWidth - layout.barWidth) / 2;
        const y = negative ? layout.baselineY : layout.baselineY - barHeight;
        const highlight = highlights.find((entry) => entry.index === index);
        const classes = ['bar'];
        if (tag !== undefined) classes.push(tagClass(allTags, tag.tag));
        if (highlight !== undefined) classes.push(highlight.kind);
        return (
          <g key={item.id} className={classes.join(' ')} data-id={item.id}>
            <rect
              className="bar-fill"
              x={x}
              y={y}
              width={layout.barWidth}
              height={barHeight}
            />
            {highlight === undefined ? null : (
              <rect
                className={`outline ${highlight.kind}`}
                x={x - 3}
                y={y - 3}
                width={layout.barWidth + 6}
                height={barHeight + 6}
              />
            )}
            <text
              className="bar-label"
              x={x + layout.barWidth / 2}
              y={negative ? y + barHeight + 14 : y - 4}
              textAnchor="middle"
            >
              {item.value}
            </text>
          </g>
        );
      })}
      <line
        className="baseline"
        x1={PADDING}
        x2={WIDTH - PADDING}
        y1={layout.baselineY}
        y2={layout.baselineY}
      />
    </g>
  );
}

function Pointers(props: { layout: ArrayLayout; marks: Marks }) {
  const { layout, marks } = props;
  const labelsByIndex = new Map<number, string[]>();
  for (const [label, pointer] of Object.entries(marks.pointers)) {
    if (pointer.target !== layout.name || typeof pointer.at !== 'number') {
      continue;
    }
    labelsByIndex.set(pointer.at, [
      ...(labelsByIndex.get(pointer.at) ?? []),
      label,
    ]);
  }
  const arrowY = layout.top + layout.height + 4;
  return (
    <g className="pointers">
      {[...labelsByIndex].map(([index, labels]) => {
        const centerX = slotX(layout, index) + layout.slotWidth / 2;
        return (
          <g key={index} className="pointer" data-at={index}>
            <polygon
              className="arrow"
              points={`${centerX},${arrowY} ${centerX - 6},${arrowY + 10} ${centerX + 6},${arrowY + 10}`}
            />
            <text
              className="pointer-label"
              x={centerX}
              y={arrowY + ARROW_HEIGHT + 6}
              textAnchor="middle"
            >
              {labels.join(', ')}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Legend(props: { step: Step; allTags: string[]; y: number }) {
  const { step, allTags, y } = props;
  const present = allTags.filter((tag) =>
    Object.values(step.marks.tags).some((entries) =>
      entries.some((entry) => entry.tag === tag),
    ),
  );
  return (
    <g className="legend" aria-label="Tag legend">
      {present.map((tag, index) => (
        <g key={tag} className="legend-entry" data-tag={tag}>
          <rect
            className={`legend-swatch ${tagClass(allTags, tag)}`}
            x={PADDING + index * 120}
            y={y}
            width={14}
            height={14}
          />
          <text
            className="legend-label"
            x={PADDING + index * 120 + 20}
            y={y + 12}
          >
            {tag}
          </text>
        </g>
      ))}
    </g>
  );
}

function Rows(props: {
  title: string;
  y: number;
  rows: Array<[string, string]>;
  emptyText: string;
}) {
  const { title, y, rows, emptyText } = props;
  return (
    <g className="panel" data-panel={title}>
      <text className="panel-title" x={PADDING} y={y}>
        {title}
      </text>
      {rows.length === 0 ? (
        <text className="panel-empty" x={PADDING} y={y + ROW_HEIGHT}>
          {emptyText}
        </text>
      ) : (
        rows.map(([key, value], row) => (
          <text
            key={key}
            className="panel-row"
            x={PADDING}
            y={y + ROW_HEIGHT * (row + 1)}
          >
            {`${key}: ${value}`}
          </text>
        ))
      )}
    </g>
  );
}

function statsSoFar(trace: Trace, stepIndex: number): Array<[string, string]> {
  const keys = trace.steps
    .slice(0, stepIndex + 1)
    .map((s) => statKey(s.operation));
  return Object.keys(trace.stats).map((name) => {
    const count = keys.filter((key) => key === name).length;
    return [name, String(count)];
  });
}

function Pseudocode(props: { trace: Trace; step: Step; y: number }) {
  const { trace, step, y } = props;
  return (
    <g className="panel" data-panel="Pseudocode">
      <text className="panel-title" x={PADDING} y={y}>
        Pseudocode
      </text>
      {step.depth === undefined ? null : (
        <text
          className="depth-badge"
          x={WIDTH - PADDING}
          y={y}
          textAnchor="end"
        >
          {`depth ${step.depth}`}
        </text>
      )}
      {trace.algorithm.pseudocode.map((text, row) => {
        const current = step.line === row;
        return (
          <g
            // biome-ignore lint/suspicious/noArrayIndexKey: pseudocode rows are static
            key={row}
            className={current ? 'code-line current' : 'code-line'}
            aria-current={current ? 'step' : undefined}
          >
            <rect
              className="code-highlight"
              x={PADDING - 4}
              y={y + ROW_HEIGHT * row + 6}
              width={WIDTH - 2 * PADDING + 8}
              height={ROW_HEIGHT}
            />
            <text
              className="code-text"
              x={PADDING}
              y={y + ROW_HEIGHT * (row + 1) + 4}
              xmlSpace="preserve"
            >
              {text}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function StepView(props: { trace: Trace; stepIndex: number }) {
  const { trace, stepIndex } = props;
  const step = trace.steps[stepIndex];
  if (step === undefined) {
    throw new RangeError(`Step ${stepIndex} is out of range`);
  }
  const allTags = tagNames(trace);
  let y = 8;
  const arrays: ArrayLayout[] = [];
  for (const [name, structure] of Object.entries(step.state)) {
    if (structure.kind !== 'array') continue;
    const layout = layoutArray({ trace, name, items: structure.items, top: y });
    arrays.push(layout);
    y += layout.height + ARROW_HEIGHT * 2 + 16;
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
  const stats = statsSoFar(trace, stepIndex);
  y += ROW_HEIGHT * (Math.max(stats.length, 1) + 1) + 8;
  const codeY = y;
  const height = codeY + ROW_HEIGHT * (trace.algorithm.pseudocode.length + 1);
  return (
    // biome-ignore lint/a11y/useSemanticElements: fieldset cannot be an svg root
    <svg
      className="step"
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="group"
      aria-label={`${trace.algorithm.name}, step ${stepIndex + 1} of ${trace.steps.length}`}
    >
      {arrays.map((layout) => (
        <g key={layout.name} className="array" data-structure={layout.name}>
          <Ranges layout={layout} marks={step.marks} />
          <Bars layout={layout} step={step} allTags={allTags} />
          <Pointers layout={layout} marks={step.marks} />
        </g>
      ))}
      <Legend step={step} allTags={allTags} y={legendY} />
      <Rows title="Variables" y={varsY} rows={vars} emptyText="none" />
      <g className="panel" data-panel="Note">
        <text className="panel-title" x={PADDING} y={noteY}>
          Note
        </text>
        <g aria-live="polite" className="note">
          <text className="panel-row" x={PADDING} y={noteY + ROW_HEIGHT}>
            {step.note ?? ''}
          </text>
        </g>
      </g>
      <Rows title="Stats" y={statsY} rows={stats} emptyText="none" />
      <Pseudocode trace={trace} step={step} y={codeY} />
    </svg>
  );
}

export function renderStep(trace: Trace, stepIndex: number) {
  return <StepView trace={trace} stepIndex={stepIndex} />;
}
