import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { trace } from '../trace/index.js';
import { App } from './app.js';

const demoTrace = trace(demoSwapDef, { values: [5, 2, 8, 1, 9] });

test('App lists each algorithm name from the given menuGroups', () => {
  const html = renderToStaticMarkup(
    <App
      trace={demoTrace}
      search=""
      menuGroups={() => [
        {
          name: 'Sorting',
          hidden: false,
          defs: [
            {
              id: 'swap-one',
              name: 'Swap one',
              pseudocode: [],
              inputFields: [],
              validate() {},
              setup: () => ({}),
              run() {},
            },
          ],
        },
      ]}
    />,
  );
  expect(html).toContain('<h2>Sorting</h2><ul><li>Swap one</li></ul>');
});

test('App passes its search to menuGroups', () => {
  const html = renderToStaticMarkup(
    <App
      trace={demoTrace}
      search="?probe"
      menuGroups={(search) => [
        { name: `Searched ${search}`, hidden: false, defs: [] },
      ]}
    />,
  );
  expect(html).toContain('<h2>Searched ?probe</h2>');
});

test('App shows demo-swap step 0 from the given trace', () => {
  const html = renderToStaticMarkup(
    <App search="" menuGroups={() => []} trace={demoTrace} />,
  );
  expect(html).toContain('aria-label="Demo: swap, step 1 of 7"');
});
