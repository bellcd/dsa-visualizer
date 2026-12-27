import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { binarySearchDef } from '../algorithms/binary-search.js';
import { bubbleSortEarlyExitDef } from '../algorithms/bubble-sort-early-exit.js';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { permutationsBacktrackingDef } from '../algorithms/permutations-backtracking.js';
import { App } from './app.js';

const newSeed = () => 7;

test('App lists each algorithm in the dropdown under its group and selects the current one', () => {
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
    '<select class="algorithm-picker" aria-label="Algorithm"><optgroup label="Sorting"><option value="demo-swap" selected="">Demo: swap</option></optgroup></select>',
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
  expect(html).toContain('<optgroup label="Searched ?probe"></optgroup>');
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
    '<p role="alert" class="input-error">values must hold exactly 5 items, got 2</p>',
  );
  expect(html).not.toContain('aria-label="Demo: swap, step');
});

test('App offers a button for each edge case the algorithm declares', () => {
  const withEdgeCases = {
    ...demoSwapDef,
    edgeCases: [
      { name: 'Empty', input: { values: [] } },
      { name: 'One item', input: { values: [1] } },
    ],
  };
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => [
        { name: 'Algorithms', hidden: false, defs: [withEdgeCases] },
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

test("App shows bubble sort's explanation in the first tab", () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search="?alg=bubble-sort-early-exit"
      menuGroups={() => [
        { name: 'Sorting', hidden: false, defs: [bubbleSortEarlyExitDef] },
      ]}
    />,
  );
  const expected =
    '<div class="explanation">' +
    '<p>Bubble sort splits the array into two parts: an unsorted part on the left and a sorted part on the right. The sorted part starts empty.</p>' +
    '<p>Each pass goes through the unsorted part, compares neighbors, and swaps any pair that&#x27;s out of order. That guarantees the largest unsorted element ends up at the right end of the unsorted part. It then belongs to the sorted part, so after every pass the sorted part grows by one and the unsorted part shrinks by one. Other elements may also move, or bubble, to the right along the way, which is where the name comes from.</p>' +
    '<p>This version can also stop early. If a pass makes no swaps, the unsorted part was already in order, so the whole array is sorted.</p></div>';
  expect(html).toContain(expected);
});

test('App shows no explanation for an algorithm that has none', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => [
        { name: 'Fixtures', hidden: false, defs: [demoSwapDef] },
      ]}
    />,
  );
  expect(html).not.toContain('class="explanation"');
  expect(html).not.toContain('>Explanation</button>');
});

test("App shows a new call's arguments and the globals, without its caller's variables", () => {
  const input = encodeURIComponent('{"values":"1, 2"}');
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search={`?alg=permutations-backtracking&input=${input}&step=8`}
      menuGroups={() => [
        {
          name: 'Algorithms',
          hidden: false,
          defs: [permutationsBacktrackingDef],
        },
      ]}
    />,
  );
  expect(html).toContain(
    'aria-label="Permutations, backtracking, step 8 of 41"',
  );
  expect(html).toContain(
    '<dl class="variables"><div><dt>n</dt><dd>2</dd></div><div><dt>found</dt><dd>0</dd></div><div><dt>start</dt><dd>1</dd></div></dl>',
  );
});

test('App shows the validation error outside the tabs, whichever tab is open', () => {
  const input = encodeURIComponent('{"values":"1"}');
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search={`?alg=bubble-sort-early-exit&input=${input}`}
      menuGroups={() => [
        { name: 'Sorting', hidden: false, defs: [bubbleSortEarlyExitDef] },
      ]}
    />,
  );
  expect(html).toContain(
    'aria-selected="true" aria-controls="panel-explanation"',
  );
  expect(html.indexOf('role="alert"')).toBeLessThan(
    html.indexOf('role="tablist"'),
  );
});

test('App offers Reset, Back, Play and Forward and no First or Last', () => {
  const html = renderAt('');
  expect(html).toContain(
    '<div class="buttons"><button type="button">Reset</button><button type="button">Back</button><button type="button" class="play">Play</button><button type="button">Forward</button></div>',
  );
});

test('App lists explanation, input, clarifying questions and complexity as tabs', () => {
  const html = renderToStaticMarkup(
    <App
      newSeed={newSeed}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => [
        { name: 'Algorithms', hidden: false, defs: [binarySearchDef] },
      ]}
    />,
  );
  const expected = [
    '<button type="button" role="tab" id="tab-explanation" aria-selected="true" aria-controls="panel-explanation">Explanation</button>',
    '<button type="button" role="tab" id="tab-input" aria-selected="false" aria-controls="panel-input">Input</button>',
    '<button type="button" role="tab" id="tab-stats" aria-selected="false" aria-controls="panel-stats">Stats</button>',
    '<button type="button" role="tab" id="tab-questions" aria-selected="false" aria-controls="panel-questions">Clarifying questions</button>',
    '<button type="button" role="tab" id="tab-complexity" aria-selected="false" aria-controls="panel-complexity">Complexity</button>',
  ].join('');
  expect(html).toContain(expected);
});
