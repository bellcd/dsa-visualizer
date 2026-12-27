// PROTOTYPE D, Run map: the whole run is one picture. Each item is a thread, each swap a crossing; you scrub the map itself.
import type { PointerEvent } from 'react';
import { slotsTouched } from '../../trace/index.js';
import { traceFacts } from '../trace-facts.js';
import {
  Transport,
  StatsLine,
  arraysOf,
  Chart,
  codeAt,
  Cost,
  describe,
  Idea,
  InputBar,
  Picker,
  Questions,
  stackAt,
  Tabs,
  useSize,
  varsAt,
  type View,
} from './shared.js';

const PAST_ROW = 11;

function RunMap({ view }: { view: View }) {
  const { ref, width, height } = useSize<HTMLDivElement>();
  const { trace, stepIndex, last } = view;
  const first = trace.steps[0];
  const name = first === undefined ? undefined : arraysOf(first)[0]?.name;
  const tall = window.innerWidth < 760;
  const facts = traceFacts(trace);
  const itemsAt = (index: number) => {
    const step = trace.steps[index];
    return step === undefined
      ? []
      : (arraysOf(step).find((entry) => entry.name === name)?.items ?? []);
  };
  const count = Math.max(itemsAt(0).length, 1);
  const [low, high] = facts.extents.get(name ?? '') ?? [0, 1];
  const point = (time: number, slot: number): [number, number] =>
    tall
      ? [((slot + 0.5) / count) * width, (stepIndex - time) * PAST_ROW + 8]
      : [
          16 + (time / Math.max(last, 1)) * (width - 32),
          14 + ((slot + 0.5) / count) * (height - 28),
        ];
  const shown = trace.steps
    .map((step, time) => ({ step, time }))
    .filter(
      ({ time }) =>
        !tall || (time <= stepIndex && (stepIndex - time) * PAST_ROW < height),
    );
  const threads = new Map<number, { value: number; points: string[] }>();
  const pointerPaths = new Map<string, string[]>();
  for (const { step, time } of shown) {
    for (const [slot, item] of itemsAt(time).entries()) {
      const thread = threads.get(item.id) ?? { value: item.value, points: [] };
      thread.points.push(point(time, slot).join(','));
      threads.set(item.id, thread);
    }
    for (const [label, pointer] of Object.entries(step.marks.pointers)) {
      if (pointer.target !== name || typeof pointer.at !== 'number') continue;
      const slot = Math.min(count - 0.5, Math.max(-0.5, pointer.at));
      const path = pointerPaths.get(label) ?? [];
      path.push(point(time, slot).join(','));
      pointerPaths.set(label, path);
    }
  }
  const scrub = (event: PointerEvent<HTMLDivElement>) => {
    if (tall || (event.type === 'pointermove' && event.buttons === 0)) return;
    const box = event.currentTarget.getBoundingClientRect();
    view.goTo(
      Math.round(((event.clientX - box.left - 16) / (width - 32)) * last),
    );
  };
  const [nowX] = point(stepIndex, 0);
  const thick = Math.min(16, ((tall ? width : height) / count) * 0.42);
  return (
    <div
      className="d-map"
      ref={ref}
      onPointerDown={scrub}
      onPointerMove={scrub}
    >
      <svg
        width={width}
        height={height}
        role="img"
        aria-label="Every step of the run"
      >
        {[...threads].map(([id, thread]) => (
          <polyline
            key={id}
            points={thread.points.join(' ')}
            fill="none"
            strokeWidth={thick}
            strokeLinejoin="round"
            strokeLinecap="round"
            stroke={`color-mix(in oklch, var(--d-high) ${Math.round(((thread.value - low) / Math.max(high - low, 1)) * 100)}%, var(--d-low))`}
          />
        ))}
        {shown.flatMap(({ step, time }) => {
          const slots = slotsTouched(step.operation, name ?? '');
          const from = slots[0];
          if (from === undefined || step.operation.op === 'swap') return [];
          const to = slots.at(-1) ?? from;
          const [x1, y1] = point(time, from.index);
          const [x2, y2] = point(time, to.index);
          return [
            <line
              key={time}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              className="d-compare"
            />,
            <circle
              key={`${time}c`}
              cx={x1}
              cy={y1}
              r={2.5}
              className="d-dot"
            />,
          ];
        })}
        {[...pointerPaths].map(([label, points]) => (
          <polyline
            key={label}
            className="d-pointer"
            points={points.join(' ')}
            stroke={`var(--pointer-${facts.pointerNames.indexOf(label) % 5})`}
          />
        ))}
        {tall ? null : (
          <rect
            className="d-future"
            x={nowX}
            y={0}
            width={Math.max(0, width - nowX)}
            height={height}
          />
        )}
        {tall ? null : (
          <line className="d-now" x1={nowX} x2={nowX} y1={0} y2={height} />
        )}
      </svg>
      {tall
        ? null
        : Object.entries(trace.steps[stepIndex]?.marks.pointers ?? {}).flatMap(
            ([label, pointer], row, all) => {
              if (typeof pointer.at !== 'number') return [];
              const slot = Math.min(count - 0.5, Math.max(-0.5, pointer.at));
              const sharing = all
                .slice(0, row)
                .filter(([, other]) => other.at === pointer.at).length;
              return [
                <em
                  key={label}
                  className={nowX < 90 ? 'right' : ''}
                  style={{
                    left: nowX + (nowX < 90 ? 1 : -1) * sharing * 44,
                    top: point(0, slot)[1],
                    background: `var(--pointer-${facts.pointerNames.indexOf(label) % 5})`,
                  }}
                >
                  {label}
                </em>,
              ];
            },
          )}
      {tall
        ? null
        : itemsAt(stepIndex).map((item, slot) => (
            <b
              key={item.id}
              className={nowX > width - 60 ? 'left' : ''}
              style={{ left: nowX, top: point(0, slot)[1] }}
            >
              {item.value}
            </b>
          ))}
    </div>
  );
}

function Key({ view }: { view: View }) {
  const facts = traceFacts(view.trace);
  const operations = new Set(view.trace.steps.map((step) => step.operation.op));
  return (
    <div className="d-key">
      <span>
        <i className="thread" />
        one item, stronger colour = larger value
      </span>
      {facts.pointerNames.map((name, tone) => (
        <span key={name} style={{ color: `var(--pointer-${tone % 5})` }}>
          <i className="dash" />
          where <b>{name}</b> points
        </span>
      ))}
      {operations.has('compare') || operations.has('compareValue') ? (
        <span>
          <i className="tick" />
          compare
        </span>
      ) : null}
      {operations.has('swap') ? (
        <span>
          <b>✕</b>threads crossing = swap
        </span>
      ) : null}
    </div>
  );
}

export function VariantD({ view }: { view: View }) {
  const stack = stackAt(view);
  const now = (
    <div className="d-say">
      <p>{describe(view)}</p>
      <code>{codeAt(view) || '\u00a0'}</code>
      <StatsLine view={view} />
      <div className="b-chips">
        {varsAt(view).all.map(([name, value]) => (
          <span key={name}>
            {name} <b>{`${value}`}</b>
          </span>
        ))}
      </div>
      {stack === undefined ? null : (
        <div className="b-crumbs">
          {stack.map((frame) => (
            <span key={frame.call}>{frame.call}</span>
          ))}
        </div>
      )}
    </div>
  );
  const code = (
    <pre className="d-code">
      {view.def.pseudocode.map((text, row) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static rows
        <code key={row} className={view.step.line === row ? 'now' : ''}>
          {text}
        </code>
      ))}
    </pre>
  );
  const tabs = [
    { name: 'Code', body: code },
    { name: 'Idea', body: <Idea view={view} /> },
    { name: 'Input', body: <InputBar view={view} /> },
    { name: 'Complexity', body: <Cost view={view} /> },
    { name: 'Questions', body: <Questions view={view} /> },
  ];
  return (
    <div className="vd">
      <header>
        <Picker view={view} />
        <Transport view={view} />
      </header>
      <Key view={view} />
      <RunMap view={view} />
      <section className="d-chart">
        <Chart view={view} />
      </section>
      {now}
      <Tabs className="d-tabs" tabs={tabs} />
    </div>
  );
}
