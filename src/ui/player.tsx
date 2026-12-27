import type { Trace } from '../trace/index.js';
import { Chart } from './chart.js';
import { Controls } from './controls.js';
import { useFlip } from './flip.js';
import { Pseudocode, Stats, StepSentence, Variables } from './step-panels.js';
import { usePlayback } from './use-playback.js';

type PlayerProps = {
  trace: Trace;
  stepIndex: number;
  onStepIndexChange: (stepIndex: number) => void;
};

export function Player(props: PlayerProps) {
  const { trace, stepIndex, onStepIndexChange } = props;
  const stepCount = trace.steps.length;
  const playback = usePlayback({ stepCount, stepIndex, onStepIndexChange });
  const stageRef = useFlip({ trace, stepIndex, speed: playback.speed });
  return (
    <section aria-label="Player">
      <div ref={stageRef}>
        <Chart trace={trace} stepIndex={stepIndex} />
      </div>
      <StepSentence trace={trace} stepIndex={stepIndex} />
      <Variables trace={trace} stepIndex={stepIndex} />
      <section className="panel">
        <h2>Stats</h2>
        <Stats trace={trace} stepIndex={stepIndex} />
      </section>
      <Pseudocode trace={trace} stepIndex={stepIndex} />
      <Controls
        playback={playback}
        stepIndex={stepIndex}
        stepCount={stepCount}
      />
    </section>
  );
}
