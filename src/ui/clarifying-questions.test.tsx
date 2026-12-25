import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { binarySearchDef } from '../algorithms/binary-search.js';
import { reverseInPlaceDef } from '../algorithms/reverse-in-place.js';
import { App } from './app.js';

function renderApp(def: typeof binarySearchDef | typeof reverseInPlaceDef) {
  return renderToStaticMarkup(
    <App
      newSeed={() => 7}
      onSearchChange={() => {}}
      search=""
      menuGroups={() => [{ name: 'Algorithms', hidden: false, defs: [def] }]}
    />,
  );
}

test('App shows each clarifying question with its answer in a drawer', () => {
  const html = renderApp(binarySearchDef);
  expect(html).toContain('<h2>Clarifying questions</h2>');
  expect(html).toContain(
    '<dt>What if the target appears more than once?</dt><dd>',
  );
});

test('App shows no clarifying questions section when the list is empty', () => {
  expect(renderApp(reverseInPlaceDef)).not.toContain('Clarifying questions');
});
