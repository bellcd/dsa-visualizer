import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { App } from './app.js';

const newSeed = () => 7;

test('App lists each algorithm as a button and marks the current one', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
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
    <App newSeed={newSeed} search="" menuGroups={() => []} />,
  );
  expect(html).not.toContain('<form');
  expect(html).not.toContain('step 1 of');
});
