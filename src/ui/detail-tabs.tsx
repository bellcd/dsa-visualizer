import type { ReactNode } from 'react';
import type { AnyAlgorithmDef } from '../algorithms/index.js';
import type { Trace } from '../trace/index.js';
import { ClarifyingQuestions } from './clarifying-questions.js';
import { ComplexityPanel } from './complexity.js';
import { Stats } from './step-panels.js';
import type { Tab } from './tabs.js';

function Explanation(props: { paragraphs: string[] }) {
  return (
    <div className="explanation">
      {props.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

export function detailTabs(params: {
  def: AnyAlgorithmDef | undefined;
  trace: Trace | undefined;
  stepIndex: number;
  form: ReactNode;
}): Tab[] {
  const { def, trace, stepIndex, form } = params;
  const { explanation, clarifyingQuestions, complexity } = def ?? {};
  const tabs: Array<Tab | undefined> = [
    explanation === undefined
      ? undefined
      : {
          id: 'explanation',
          label: 'Explanation',
          content: <Explanation paragraphs={explanation} />,
        },
    { id: 'input', label: 'Input', content: form },
    trace === undefined || Object.keys(trace.stats).length === 0
      ? undefined
      : {
          id: 'stats',
          label: 'Stats',
          content: <Stats trace={trace} stepIndex={stepIndex} />,
        },
    clarifyingQuestions === undefined || clarifyingQuestions.length === 0
      ? undefined
      : {
          id: 'questions',
          label: 'Clarifying questions',
          content: <ClarifyingQuestions questions={clarifyingQuestions} />,
        },
    complexity === undefined
      ? undefined
      : {
          id: 'complexity',
          label: 'Complexity',
          content: <ComplexityPanel complexity={complexity} />,
        },
  ];
  return tabs.filter((tab) => tab !== undefined);
}
