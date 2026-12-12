import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Trace } from '../trace/index.js';
import { renderStep } from './render-step.js';

function speedOptions() {
  return [0.5, 1, 2, 4];
}
const STEP_INTERVAL_MS = 1600;
const FLIP_DURATION_MS = 600;

type PlayerProps = {
  trace: Trace;
  stepIndex: number;
  onStepIndexChange: (stepIndex: number) => void;
};

type Box = { x: number; width?: number };
type Placed = Box & { element: Element };

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  );
}

type Positions = { trace: Trace; boxByKey: Map<string, Box> };

function place(
  placed: Map<string, Placed>,
  key: [string, string | null],
  element: Element,
  box: { x: string | null | undefined; width?: string | null },
) {
  const structure = element.closest('.array')?.getAttribute('data-structure');
  if (structure == null || key[1] == null || box.x == null) return;
  placed.set(JSON.stringify([structure, ...key]), {
    element,
    x: Number(box.x),
    width: box.width == null ? undefined : Number(box.width),
  });
}

function readPositions(stage: HTMLElement): Map<string, Placed> {
  const placed = new Map<string, Placed>();
  for (const bar of stage.querySelectorAll('.bar')) {
    place(placed, ['bar', bar.getAttribute('data-id')], bar, {
      x: bar.querySelector('.bar-fill')?.getAttribute('x'),
    });
  }
  for (const pointer of stage.querySelectorAll('.pointer')) {
    place(placed, ['pointer', pointer.getAttribute('data-pointer')], pointer, {
      x: pointer.getAttribute('data-x'),
    });
  }
  for (const range of stage.querySelectorAll('.range')) {
    const name = range.getAttribute('data-range');
    const band = range.querySelector('.range-band');
    const label = range.querySelector('.range-label');
    if (band !== null) {
      place(placed, ['range', name], band, {
        x: band.getAttribute('x'),
        width: band.getAttribute('width'),
      });
    }
    if (label !== null) {
      place(placed, ['range-label', name], label, {
        x: label.getAttribute('x'),
      });
    }
  }
  return placed;
}

// Keyframe that puts a box drawn at `after` back where `before` was. SVG
// transforms scale about the view box origin, so scaling by s moves x to s * x.
function startFrom(before: Box, after: Box): string | undefined {
  const scale =
    before.width === undefined || after.width === undefined || after.width === 0
      ? 1
      : before.width / after.width;
  if (before.x === after.x && scale === 1) return undefined;
  const shift = before.x - scale * after.x;
  return scale === 1
    ? `translateX(${shift}px)`
    : `translateX(${shift}px) scaleX(${scale})`;
}

function animateMoves(
  before: Map<string, Box>,
  placed: Map<string, Placed>,
  duration: number,
) {
  for (const [key, { element, ...after }] of placed) {
    const was = before.get(key);
    const from = was === undefined ? undefined : startFrom(was, after);
    if (from !== undefined) {
      element.animate([{ transform: from }, { transform: 'none' }], {
        duration,
        easing: 'ease-in-out',
      });
    }
  }
}

function useFlip(params: { trace: Trace; stepIndex: number; speed: number }) {
  const { trace, stepIndex, speed } = params;
  const stageRef = useRef<HTMLDivElement>(null);
  const previous = useRef<Positions | undefined>(undefined);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per rendered step
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (stage === null) return;
    const placed = readPositions(stage);
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (!reduced && previous.current?.trace === trace) {
      animateMoves(previous.current.boxByKey, placed, FLIP_DURATION_MS / speed);
    }
    const boxByKey = new Map(
      [...placed].map(([key, { x, width }]) => [key, { x, width }]),
    );
    previous.current = { trace, boxByKey };
  }, [trace, stepIndex]);
  return stageRef;
}

export function Player(props: PlayerProps) {
  const { trace, stepIndex, onStepIndexChange } = props;
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const lastIndex = trace.steps.length - 1;
  const stageRef = useFlip({ trace, stepIndex, speed });

  const clampTo = (index: number) =>
    onStepIndexChange(Math.min(lastIndex, Math.max(0, index)));
  const togglePlaying = () => {
    if (!playing && stepIndex === lastIndex) onStepIndexChange(0);
    setPlaying(!playing);
  };

  useEffect(() => {
    if (!playing) return;
    if (stepIndex >= lastIndex) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(
      () => onStepIndexChange(stepIndex + 1),
      STEP_INTERVAL_MS / speed,
    );
    return () => clearTimeout(timer);
  }, [playing, stepIndex, lastIndex, speed, onStepIndexChange]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      if (event.key === ' ' && event.target instanceof HTMLButtonElement) {
        return;
      }
      const handlers = new Map([
        [' ', togglePlaying],
        ['ArrowLeft', () => clampTo(stepIndex - 1)],
        ['ArrowRight', () => clampTo(stepIndex + 1)],
        ['Home', () => clampTo(0)],
        ['End', () => clampTo(lastIndex)],
      ]);
      const handler = handlers.get(event.key);
      if (handler === undefined) return;
      event.preventDefault();
      handler();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <section aria-label="Player">
      <div ref={stageRef}>{renderStep(trace, stepIndex)}</div>
      <div className="controls">
        <button type="button" onClick={() => clampTo(0)}>
          First
        </button>
        <button type="button" onClick={() => clampTo(stepIndex - 1)}>
          Back
        </button>
        <button type="button" className="play" onClick={togglePlaying}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" onClick={() => clampTo(stepIndex + 1)}>
          Forward
        </button>
        <button type="button" onClick={() => clampTo(lastIndex)}>
          Last
        </button>
        <output aria-label="Step counter">{`${stepIndex + 1} / ${trace.steps.length}`}</output>
      </div>
      <input
        type="range"
        aria-label="Scrubber"
        min={0}
        max={lastIndex}
        value={stepIndex}
        onChange={(event) => clampTo(Number(event.target.value))}
      />
      <label>
        Speed
        <select
          value={speed}
          onChange={(event) => setSpeed(Number(event.target.value))}
        >
          {speedOptions().map((option) => (
            <option key={option} value={option}>
              {`${option}×`}
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}
