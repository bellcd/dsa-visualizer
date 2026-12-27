import { useLayoutEffect, useRef } from 'react';
import type { Trace } from '../trace/index.js';

const FLIP_DURATION_MS = 600;

type Box = { x: number; width?: number };
type Placed = Box & { element: Element };
type Positions = {
  trace: Trace;
  stepIndex: number;
  boxByKey: Map<string, Box>;
};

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
  for (const band of stage.querySelectorAll('.range-band')) {
    place(placed, ['range', band.getAttribute('data-range')], band, {
      x: band.getAttribute('x'),
      width: band.getAttribute('width'),
    });
  }
  for (const label of stage.querySelectorAll('.range-label')) {
    place(placed, ['range-label', label.getAttribute('data-range')], label, {
      x: label.getAttribute('x'),
    });
  }
  return placed;
}

// NOTE: SVG transforms scale about the view box origin, so scaling by s moves x to s * x.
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

export function useFlip(params: {
  trace: Trace;
  stepIndex: number;
  speed: number;
}) {
  const { trace, stepIndex, speed } = params;
  const stageRef = useRef<HTMLDivElement>(null);
  const previous = useRef<Positions | undefined>(undefined);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (stage === null) return;
    const placed = readPositions(stage);
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const last = previous.current;
    if (!reduced && last?.trace === trace && last.stepIndex !== stepIndex) {
      animateMoves(last.boxByKey, placed, FLIP_DURATION_MS / speed);
    }
    const boxByKey = new Map(
      [...placed].map(([key, { x, width }]) => [key, { x, width }]),
    );
    previous.current = { trace, stepIndex, boxByKey };
  }, [trace, stepIndex, speed]);
  return stageRef;
}
