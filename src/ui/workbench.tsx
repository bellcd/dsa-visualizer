import type { Trace } from '../trace/index.js';
import { Chart } from './chart.js';
import { Controls } from './controls.js';
import { useFlip } from './flip.js';
import {
  CurrentLine,
  Pseudocode,
  StepSentence,
  Variables,
} from './step-panels.js';
import { usePlayback } from './use-playback.js';

export function Workbench(props: {
  trace: Trace;
  stepIndex: number;
  onStepIndexChange: (stepIndex: number) => void;
  phone: boolean;
}) {
  const { trace, stepIndex, onStepIndexChange, phone } = props;
  const playback = usePlayback({
    stepCount: trace.steps.length,
    stepIndex,
    onStepIndexChange,
  });
  const stageRef = useFlip({ trace, stepIndex, speed: playback.speed });
  return (
    <>
      <div className="workbench">
        {phone ? (
          <CurrentLine trace={trace} stepIndex={stepIndex} />
        ) : (
          <div className="pseudocode-column">
            <Pseudocode trace={trace} stepIndex={stepIndex} />
          </div>
        )}
        <div className="chart-column" ref={stageRef}>
          <Chart trace={trace} stepIndex={stepIndex} phone={phone} />
        </div>
        <div className="variables-column">
          <Variables trace={trace} stepIndex={stepIndex} />
        </div>
      </div>
      <StepSentence trace={trace} stepIndex={stepIndex} />
      <Controls
        playback={playback}
        stepIndex={stepIndex}
        stepCount={trace.steps.length}
      />
    </>
  );
}
