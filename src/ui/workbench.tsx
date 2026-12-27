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
import { type Tab, Tabs } from './tabs.js';
import { usePhone } from './use-phone.js';
import { usePlayback } from './use-playback.js';

export function Workbench(props: {
  trace: Trace;
  stepIndex: number;
  onStepIndexChange: (stepIndex: number) => void;
  tabs: Tab[];
  selectedTabId: string | undefined;
  onTabSelect: (id: string) => void;
}) {
  const {
    trace,
    stepIndex,
    onStepIndexChange,
    tabs,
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
      <Tabs
        tabs={phone ? [pseudocodeTab, ...tabs] : tabs}
        selectedId={selectedTabId}
        onSelect={onTabSelect}
      />
    </>
  );
}
