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

type Placed = { element: Element; x: number };

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  );
}

type Positions = { trace: Trace; xByKey: Map<string, number> };

function readPositions(stage: HTMLElement): Map<string, Placed> {
  const placed = new Map<string, Placed>();
  for (const bar of stage.querySelectorAll('.bar')) {
    const structure = bar.closest('.array')?.getAttribute('data-structure');
    const fill = bar.querySelector('.bar-fill')?.getAttribute('x');
    const id = bar.getAttribute('data-id');
    if (structure != null && fill != null && id != null) {
      placed.set(JSON.stringify([structure, 'bar', id]), {
        element: bar,
        x: Number(fill),
      });
    }
  }
  for (const pointer of stage.querySelectorAll('.pointer')) {
    const structure = pointer.closest('.array')?.getAttribute('data-structure');
    const x = pointer.getAttribute('data-x');
    const name = pointer.getAttribute('data-pointer');
    if (structure != null && x != null && name != null) {
      placed.set(JSON.stringify([structure, 'pointer', name]), {
        element: pointer,
        x: Number(x),
      });
    }
  }
  return placed;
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
      for (const [key, { element, x: after }] of placed) {
        const before = previous.current.xByKey.get(key);
        if (before !== undefined && before !== after) {
          element.animate(
            [
              { transform: `translateX(${before - after}px)` },
              { transform: 'translateX(0px)' },
            ],
            { duration: FLIP_DURATION_MS / speed, easing: 'ease-in-out' },
          );
        }
      }
    }
    const xByKey = new Map([...placed].map(([key, { x }]) => [key, x]));
    previous.current = { trace, xByKey };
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
        <button type="button" onClick={togglePlaying}>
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
