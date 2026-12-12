import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { reverseInPlaceDef } from '../algorithms/reverse-in-place.js';
import { App } from './app.js';

const newSeed = () => 7;

test('App lists each algorithm as a button and marks the current one', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => [
        { name: 'Sorting', hidden: false, defs: [demoSwapDef] },
      ]}
    />,
  );
  expect(html).toContain(
    '<h2>Sorting</h2><ul><li><button type="button" aria-current="true">Demo: swap</button></li></ul>',
  );
});

test('App passes its search to menuGroups', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search="?probe"
      menuGroups={(search) => [
        { name: `Searched ${search}`, hidden: false, defs: [] },
      ]}
    />,
  );
  expect(html).toContain('<h2>Searched ?probe</h2>');
});

test('App shows the first step of the default input of the first algorithm', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => [
        { name: 'Sorting', hidden: false, defs: [demoSwapDef] },
      ]}
    />,
  );
  expect(html).toContain('aria-label="Demo: swap, step 1 of 7"');
  expect(html).toContain('value="5, 2, 8, -3, 9"');
});

test('App shows no form and no trace without an algorithm', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => []}
    />,
  );
  expect(html).not.toContain('<form');
  expect(html).not.toContain('step 1 of');
});

const createGroups = () => [
  { name: 'Fixtures', hidden: false, defs: [demoSwapDef] },
];

function renderAt(search: string): string {
  return renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search={search}
      menuGroups={() => createGroups()}
    />,
  );
}

test('App starts on the step in the URL', () => {
  expect(renderAt('?alg=demo-swap&step=4')).toContain(
    'aria-label="Demo: swap, step 4 of 7"',
  );
});

test('App clamps a step past the end of the trace to the last step', () => {
  expect(renderAt('?alg=demo-swap&step=99')).toContain(
    'aria-label="Demo: swap, step 7 of 7"',
  );
});

test('App shows the input from the URL in the form', () => {
  const input = encodeURIComponent('{"values":"1, 2, 3, 4, 5"}');
  expect(renderAt(`?alg=demo-swap&input=${input}`)).toContain(
    'value="1, 2, 3, 4, 5"',
  );
});

test('App shows the seed from the URL in the form', () => {
  expect(renderAt('?alg=demo-swap&seed=9')).toContain('value="9"');
});

test('App shows the validation error and no trace for an invalid input in the URL', () => {
  const input = encodeURIComponent('{"values":"1, 2"}');
  const html = renderAt(`?alg=demo-swap&input=${input}`);
  expect(html).toContain(
    '<p role="alert">values must hold exactly 5 items, got 2</p>',
  );
  expect(html).not.toContain('aria-label="Demo: swap, step');
});

test('App offers a button for each edge case the algorithm declares', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => [
        { name: 'Algorithms', hidden: false, defs: [reverseInPlaceDef] },
      ]}
    />,
  );
  expect(html).toContain(
    '<fieldset class="edge-cases"><legend>Edge cases</legend><button type="button">Empty</button><button type="button">One item</button>',
  );
});

test('App shows no edge cases when the algorithm declares none', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => [
        { name: 'Sorting', hidden: false, defs: [demoSwapDef] },
      ]}
    />,
  );
  expect(html).not.toContain('Edge cases');
});
