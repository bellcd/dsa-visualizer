import type { ClarifyingQuestion } from '../trace/index.js';

export function ClarifyingQuestions(props: {
  questions: ClarifyingQuestion[];
}) {
  const { questions } = props;
  return (
    <dl className="clarifying-questions">
      {questions.map((entry) => (
        <div key={entry.question}>
          <dt>{entry.question}</dt>
          <dd>{entry.answer}</dd>
        </div>
      ))}
    </dl>
  );
}
