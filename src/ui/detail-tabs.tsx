import type { ReactNode } from 'react';
import type { AnyAlgorithmDef } from '../algorithms/index.js';
import type { Trace } from '../trace/index.js';
import { ClarifyingQuestions } from './clarifying-questions.js';
import { ComplexityPanel } from './complexity.js';
import { Stats } from './step-panels.js';
import { type Tab, Tabs } from './tabs.js';

function Explanation(props: { paragraphs: string[] }) {
  return (
    <div className="explanation">
      {props.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

export function DetailTabs(props: {
  def: AnyAlgorithmDef | undefined;
  trace: Trace | undefined;
  stepIndex: number;
  form: ReactNode;
  leadingTab: Tab | undefined;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}) {
  const { def, trace, stepIndex, form, leadingTab } = props;
  const { explanation, clarifyingQuestions, complexity } = def ?? {};
  const tabs: Tab[] = [];
  if (leadingTab !== undefined) tabs.push(leadingTab);
  if (explanation !== undefined) {
    tabs.push({
      id: 'explanation',
      label: 'Explanation',
      content: <Explanation paragraphs={explanation} />,
    });
  }
  tabs.push({ id: 'input', label: 'Input', content: form });
  if (trace !== undefined && Object.keys(trace.stats).length > 0) {
    tabs.push({
      id: 'stats',
      label: 'Stats',
      content: <Stats trace={trace} stepIndex={stepIndex} />,
    });
  }
  if (clarifyingQuestions !== undefined && clarifyingQuestions.length > 0) {
    tabs.push({
      id: 'questions',
      label: 'Clarifying questions',
      content: <ClarifyingQuestions questions={clarifyingQuestions} />,
    });
  }
  if (complexity !== undefined) {
    tabs.push({
      id: 'complexity',
      label: 'Complexity',
      content: <ComplexityPanel complexity={complexity} />,
    });
  }
  return (
    <Tabs tabs={tabs} selectedId={props.selectedId} onSelect={props.onSelect} />
  );
}
