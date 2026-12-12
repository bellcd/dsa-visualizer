import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { ComplexityPanel } from './complexity.js';

const complexity = {
  time: [{ label: 'Worst case', bigO: 'O(n)', why: 'one pass' }],
  space: [{ label: 'Extra memory', bigO: 'O(1)', why: 'two indices' }],
  terms: [{ symbol: 'n', meaning: 'the number of items' }],
};

test('ComplexityPanel shows each figure with its reason', () => {
  const html = renderToStaticMarkup(
    <ComplexityPanel complexity={complexity} />,
  );
  expect(html).toContain(
    '<dt>Worst case: <code>O(n)</code></dt><dd>one pass</dd>',
  );
  expect(html).toContain(
    '<dt>Extra memory: <code>O(1)</code></dt><dd>two indices</dd>',
  );
});

test('ComplexityPanel defines each term after explaining big O', () => {
  const html = renderToStaticMarkup(
    <ComplexityPanel complexity={complexity} />,
  );
  expect(html).toContain('<dt><code>n</code></dt><dd>the number of items</dd>');
  expect(html.indexOf('Big O')).toBeLessThan(
    html.indexOf('the number of items'),
  );
});
