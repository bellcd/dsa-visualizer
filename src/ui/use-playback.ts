import { useEffect, useState } from 'react';

const STEP_INTERVAL_MS = 1600;

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  );
}

export type Playback = {
  playing: boolean;
  speed: number;
  setSpeed: (speed: number) => void;
  togglePlaying: () => void;
  reset: () => void;
  back: () => void;
  forward: () => void;
  jumpTo: (stepIndex: number) => void;
};

export function usePlayback(params: {
  stepCount: number;
  stepIndex: number;
  onStepIndexChange: (stepIndex: number) => void;
}): Playback {
  const { stepCount, stepIndex, onStepIndexChange } = params;
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const lastIndex = stepCount - 1;

  const jumpTo = (index: number) =>
    onStepIndexChange(Math.min(lastIndex, Math.max(0, index)));
  const togglePlaying = () => {
    if (!playing && stepIndex === lastIndex) onStepIndexChange(0);
    setPlaying(!playing);
  };
  const reset = () => {
    setPlaying(false);
    onStepIndexChange(0);
  };
  const back = () => jumpTo(stepIndex - 1);
  const forward = () => jumpTo(stepIndex + 1);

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
        ['ArrowLeft', back],
        ['ArrowRight', forward],
        ['Home', () => jumpTo(0)],
        ['End', () => jumpTo(lastIndex)],
      ]);
      const handler = handlers.get(event.key);
      if (handler === undefined) return;
      event.preventDefault();
      handler();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return {
    playing,
    speed,
    setSpeed,
    togglePlaying,
    reset,
    back,
    forward,
    jumpTo,
  };
}
