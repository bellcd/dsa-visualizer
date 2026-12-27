import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { ClarifyingQuestions } from './clarifying-questions.js';

test('ClarifyingQuestions shows each question with its answer', () => {
  const html = renderToStaticMarkup(
    <ClarifyingQuestions
      questions={[
        { question: 'What if the target appears twice?', answer: 'Any match.' },
        { question: 'Is the input sorted?', answer: 'Yes.' },
      ]}
    />,
  );
  expect(html).toBe(
    '<dl class="clarifying-questions"><div><dt>What if the target appears twice?</dt><dd>Any match.</dd></div><div><dt>Is the input sorted?</dt><dd>Yes.</dd></div></dl>',
  );
});
