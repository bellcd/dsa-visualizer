import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import type { AlgorithmGroup } from '../algorithms/index.js';
import { App } from './app.js';

const groups: readonly AlgorithmGroup[] = [
  { name: 'Fixtures', hidden: false, defs: [demoSwapDef] },
];

function render(
  search: string,
  menuGroups: () => readonly AlgorithmGroup[],
): string {
  return renderToStaticMarkup(
    <App
      search={search}
      menuGroups={menuGroups}
      onSearchChange={() => {}}
      newSeed={() => 1}
    />,
  );
}

test('App lists each algorithm name from the given menuGroups', () => {
  expect(render('', () => groups)).toContain(
    '<h2>Fixtures</h2><ul><li><button type="button" aria-current="true">Demo: swap</button></li></ul>',
  );
});

test('App passes its search to menuGroups', () => {
  const html = render('?probe', () => [
    { name: 'Searched ?probe', hidden: false, defs: [] },
  ]);
  expect(html).toContain('<h2>Searched ?probe</h2>');
});

test('App starts on the first step of the default input without alg in the URL', () => {
  expect(render('', () => groups)).toContain(
    'aria-label="Demo: swap, step 1 of 7"',
  );
});

test('App starts on the step in the URL', () => {
  expect(render('?alg=demo-swap&step=4', () => groups)).toContain(
    'aria-label="Demo: swap, step 4 of 7"',
  );
});

test('App clamps a step past the end of the trace to the last step', () => {
  expect(render('?alg=demo-swap&step=99', () => groups)).toContain(
    'aria-label="Demo: swap, step 7 of 7"',
  );
});

test('App shows the input from the URL in the form', () => {
  const input = encodeURIComponent('{"values":"1, 2, 3, 4, 5"}');
  expect(render(`?alg=demo-swap&input=${input}`, () => groups)).toContain(
    'value="1, 2, 3, 4, 5"',
  );
});

test('App shows the validation error and no trace for an invalid input in the URL', () => {
  const input = encodeURIComponent('{"values":"1, 2"}');
  const html = render(`?alg=demo-swap&input=${input}`, () => groups);
  expect(html).toContain(
    '<p role="alert">values must hold exactly 5 items, got 2</p>',
  );
  expect(html).not.toContain('aria-label="Demo: swap, step');
});
