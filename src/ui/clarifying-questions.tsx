import type { ClarifyingQuestion } from '../trace/index.js';

/** The collapsible section for an algorithm's questions; nothing when it has none. */
export function ClarifyingQuestionsDrawer(props: {
  questions: ClarifyingQuestion[] | undefined;
}) {
  const { questions } = props;
  if (questions === undefined || questions.length === 0) return null;
  return (
    <details className="drawer" open>
      <summary>
        <h2>Clarifying questions</h2>
      </summary>
      <dl className="clarifying-questions">
        {questions.map((entry) => (
          <div key={entry.question}>
            <dt>{entry.question}</dt>
            <dd>{entry.answer}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
