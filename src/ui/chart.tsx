import {
  type Marks,
  type Step,
  slotsTouched,
  type Trace,
} from '../trace/index.js';
import {
  type ArrayLayout,
  arrowPoints,
  barGeometry,
  barLabelY,
  isOffEnd,
  layoutLegend,
  layoutStep,
  PADDING,
  placePointers,
  placeRangeLabels,
  pointerLabelY,
  pointerX,
  rangeLabelBlockHeight,
  rangeLabelY,
  slotX,
  WIDTH,
} from './step-layout.js';
import { traceFacts } from './trace-facts.js';

const TAG_PALETTE_SIZE = 6;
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
  const bandTop = layout.top + rangeLabelBlockHeight(layout.textScale);
  const bandHeight = layout.height - rangeLabelBlockHeight(layout.textScale);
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
          y={rangeLabelY(layout, row)}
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
        const bar = barGeometry(layout, item, index);
        const { x, y, height: barHeight } = bar;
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
            {index % layout.labelStride === 0 ? (
              <text
                className="bar-label"
                x={x + layout.barWidth / 2}
                y={barLabelY(layout, bar)}
                textAnchor="middle"
              >
                {item.value}
              </text>
            ) : null}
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
      {layout.items.map((_, index) =>
        index % layout.labelStride === 0 ? (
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
        ) : null,
      )}
    </g>
  );
}

function Pointers(props: {
  layout: ArrayLayout;
  marks: Marks;
  allPointers: string[];
}) {
  const { layout, marks, allPointers } = props;
  return (
    <g className="pointers">
      {placePointers(layout, marks).map(({ label, index, x, row }) => {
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
            <polygon className="arrow" points={arrowPoints(layout, centerX)} />
            <text
              className="pointer-label"
              x={x}
              y={pointerLabelY(layout, row)}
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

function Legend(props: {
  step: Step;
  allTags: string[];
  y: number;
  textScale: number;
}) {
  const { step, allTags, y, textScale } = props;
  const present = allTags.filter((tag) =>
    Object.values(step.marks.tags).some((entries) =>
      entries.some((entry) => entry.tag === tag),
    ),
  );
  const { swatchSize, labelOffset, labelBaseline, entryXs } = layoutLegend({
    tags: present,
    textScale,
  });
  return (
    <g className="legend" aria-label="Tag legend">
      {present.map((tag, index) => {
        const entryX = entryXs[index];
        if (entryX === undefined) throw new Error(`No legend x for ${tag}`);
        return (
          <g key={tag} className="legend-entry" data-tag={tag}>
            <rect
              className={`legend-swatch ${tagClass(allTags, tag)}`}
              x={entryX}
              y={y}
              width={swatchSize}
              height={swatchSize}
            />
            <text
              className="legend-label"
              x={entryX + labelOffset}
              y={y + labelBaseline}
            >
              {tag}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function Chart(props: {
  trace: Trace;
  stepIndex: number;
  phone: boolean;
}) {
  const { trace, stepIndex, phone } = props;
  const step = trace.steps[stepIndex];
  if (step === undefined) {
    throw new RangeError(`Step ${stepIndex} is out of range`);
  }
  const facts = traceFacts(trace);
  const allTags = facts.tagNames;
  const { arrays, legendY, height, textScale } = layoutStep({
    step,
    facts,
    phone,
  });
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
      <Legend step={step} allTags={allTags} y={legendY} textScale={textScale} />
    </svg>
  );
}
