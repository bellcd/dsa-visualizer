import type { ReactNode } from 'react';
import type { AnyAlgorithmDef } from '../algorithms/index.js';
import type { Trace } from '../trace/index.js';
import { Chart } from './chart.js';
import { Controls } from './controls.js';
import { DetailTabs } from './detail-tabs.js';
import { useFlip } from './flip.js';
import {
  CurrentLine,
  Pseudocode,
  StepSentence,
  Variables,
} from './step-panels.js';
import type { Tab } from './tabs.js';
import { usePhone } from './use-phone.js';
import { usePlayback } from './use-playback.js';

export function Workbench(props: {
  trace: Trace;
  stepIndex: number;
  onStepIndexChange: (stepIndex: number) => void;
  def: AnyAlgorithmDef;
  form: ReactNode;
  selectedTabId: string | undefined;
  onTabSelect: (id: string) => void;
}) {
  const {
    trace,
    stepIndex,
    onStepIndexChange,
    def,
    form,
    selectedTabId,
    onTabSelect,
  } = props;
  const phone = usePhone();
  const playback = usePlayback({
    stepCount: trace.steps.length,
    stepIndex,
    onStepIndexChange,
  });
  const stageRef = useFlip({ trace, stepIndex, speed: playback.speed });
  const pseudocodeTab: Tab = {
    id: 'pseudocode',
    label: 'Pseudocode',
    content: <Pseudocode trace={trace} stepIndex={stepIndex} />,
  };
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
          <Chart trace={trace} stepIndex={stepIndex} />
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
      <DetailTabs
        def={def}
        trace={trace}
        stepIndex={stepIndex}
        form={form}
        leadingTab={phone ? pseudocodeTab : undefined}
        selectedId={selectedTabId}
        onSelect={onTabSelect}
      />
    </>
  );
}
