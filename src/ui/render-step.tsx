import {
  type Marks,
  type Step,
  slotsTouched,
  type Trace,
} from '../trace/index.js';
import {
  ARROW_HALF_WIDTH,
  ARROW_HEIGHT,
  type ArrayLayout,
  barGeometry,
  isOffEnd,
  layoutStep,
  PADDING,
  placeRangeLabels,
  pointerLabelX,
  pointerX,
  RANGE_LABEL_HEIGHT,
  RANGE_LABEL_ROWS,
  ROW_HEIGHT,
  slotX,
  WIDTH,
} from './step-layout.js';
import { traceFacts } from './trace-facts.js';

const TAG_PALETTE_SIZE = 6;
const POINTER_LABEL_LINE = 14;
const BAND_PALETTE_SIZE = 4;
const POINTER_PALETTE_SIZE = 5;
const EMPTY_RANGE_WIDTH = 4;

function tagClass(allTags: string[], tag: string): string {
  return `tag-${allTags.indexOf(tag) % TAG_PALETTE_SIZE}`;
}

function Ranges(props: {
  layout: ArrayLayout;
  marks: Marks;
  allRanges: string[];
}) {
  const { layout, marks, allRanges } = props;
  const ranges = Object.entries(marks.ranges).filter(
    ([, range]) => range.target === layout.name,
  );
  const bandTop = layout.top + RANGE_LABEL_HEIGHT * RANGE_LABEL_ROWS;
  const bandHeight = layout.height - RANGE_LABEL_HEIGHT * RANGE_LABEL_ROWS;
  const placements = placeRangeLabels(
    layout,
    ranges.map(([label, range]) => ({ label, ...range })),
  );
  const bands = ranges.map(([label, range]) => {
    const empty = range.to <= range.from;
    const left = slotX(layout, range.from);
    const right = slotX(layout, Math.max(range.from, range.to));
    const bandClasses = [
      'range-band',
      `band-${allRanges.indexOf(label) % BAND_PALETTE_SIZE}`,
    ];
    if (empty) bandClasses.push('empty');
    return {
      label,
      empty,
      className: bandClasses.join(' '),
      x: empty ? left - EMPTY_RANGE_WIDTH / 2 : left,
      width: empty ? EMPTY_RANGE_WIDTH : right - left,
    };
  });
  const drawnBands = [
    ...bands.filter((band) => !band.empty),
    ...bands.filter((band) => band.empty),
  ];
  return (
    <g className="ranges">
      {drawnBands.map((band) => (
        <rect
          key={band.label}
          className={band.className}
          data-range={band.label}
          x={band.x}
          y={bandTop}
          width={band.width}
          height={bandHeight}
        />
      ))}
      {placements.map(({ label, x, row }) => (
        <text
          key={label}
          className={`range-label band-${allRanges.indexOf(label) % BAND_PALETTE_SIZE}`}
          data-range={label}
          x={x}
          y={bandTop - RANGE_LABEL_HEIGHT * row - 4}
          textAnchor="middle"
        >
          {label}
        </text>
      ))}
    </g>
  );
}

function Bars(props: { layout: ArrayLayout; step: Step; allTags: string[] }) {
  const { layout, step, allTags } = props;
  const highlights = slotsTouched(step.operation, layout.name);
  return (
    <g className="bars">
      {layout.items.map((item, index) => {
        const tag = Object.values(step.marks.tags)
          .flat()
          .find((entry) => entry.target === layout.name && entry.at === index);
        const {
          x,
          y,
          height: barHeight,
          negative,
        } = barGeometry(layout, item, index);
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

function Indices(props: { layout: ArrayLayout }) {
  const { layout } = props;
  return (
    <g className="indices">
      {layout.items.map((_, index) => (
        <text
          // biome-ignore lint/suspicious/noArrayIndexKey: an index label belongs to its slot, not to the item in it
          key={index}
          className="index-label"
          x={slotX(layout, index) + layout.slotWidth / 2}
          y={layout.indexY}
          textAnchor="middle"
        >
          {index}
        </text>
      ))}
    </g>
  );
}

function Pointers(props: {
  layout: ArrayLayout;
  marks: Marks;
  allPointers: string[];
}) {
  const { layout, marks, allPointers } = props;
  const { arrowY } = layout;
  const sharingSlot = new Map<number, number>();
  const placed = Object.entries(marks.pointers).flatMap(([label, pointer]) => {
    if (pointer.target !== layout.name || typeof pointer.at !== 'number') {
      return [];
    }
    const stack = sharingSlot.get(pointer.at) ?? 0;
    sharingSlot.set(pointer.at, stack + 1);
    return [{ label, index: pointer.at, stack }];
  });
  return (
    <g className="pointers">
      {placed.map(({ label, index, stack }) => {
        const centerX = pointerX(layout, index);
        const classes = [
          'pointer',
          `pointer-${allPointers.indexOf(label) % POINTER_PALETTE_SIZE}`,
        ];
        if (isOffEnd(layout, index)) classes.push('out-of-bounds');
        return (
          <g
            key={label}
            className={classes.join(' ')}
            data-pointer={label}
            data-at={index}
            data-x={centerX}
          >
            <polygon
              className="arrow"
              points={`${centerX},${arrowY} ${centerX - ARROW_HALF_WIDTH},${arrowY + 10} ${centerX + ARROW_HALF_WIDTH},${arrowY + 10}`}
            />
            <text
              className="pointer-label"
              x={pointerLabelX(layout, index, label)}
              y={arrowY + ARROW_HEIGHT + 6 + stack * POINTER_LABEL_LINE}
              textAnchor="middle"
            >
              {label}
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
  const facts = traceFacts(trace);
  const allTags = facts.tagNames;
  const { arrays, legendY, varsY, noteY, statsY, codeY, height, vars, stats } =
    layoutStep({ trace, step, stepIndex, facts });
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
          <Ranges
            layout={layout}
            marks={step.marks}
            allRanges={facts.rangeNames}
          />
          <Bars layout={layout} step={step} allTags={allTags} />
          <Indices layout={layout} />
          <Pointers
            layout={layout}
            marks={step.marks}
            allPointers={facts.pointerNames}
          />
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
