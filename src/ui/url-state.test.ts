import { expect, test } from 'vitest';
import { buildSearch, parseUrlState } from './url-state.js';

test('parseUrlState reads alg, input, seed and step from the query string', () => {
  const search = `?alg=demo-swap&input=${encodeURIComponent('{"values":"5, 2, 8"}')}&seed=7&step=3`;
  const expected = {
    algorithmId: 'demo-swap',
    texts: { values: '5, 2, 8' },
    seed: 7,
    stepNumber: 3,
  };
  expect(parseUrlState(search)).toEqual(expected);
});

test('parseUrlState leaves every part undefined for an empty query string', () => {
  const expected = {
    algorithmId: undefined,
    texts: undefined,
    seed: undefined,
    stepNumber: undefined,
  };
  expect(parseUrlState('')).toEqual(expected);
});

test('parseUrlState ignores an input that is not a JSON object of strings', () => {
  expect(parseUrlState('?input=5,2,8').texts).toBeUndefined();
  expect(parseUrlState('?input=%7B%22values%22%3A%5B5%5D%7D').texts).toBe(
    undefined,
  );
});

test('parseUrlState ignores a seed or step that is not a whole number', () => {
  const parsed = parseUrlState('?seed=abc&step=-2');
  expect([parsed.seed, parsed.stepNumber]).toEqual([undefined, undefined]);
});

test('buildSearch output parses back to the same state and keeps other parameters', () => {
  const search = buildSearch({
    currentSearch: '?fixtures',
    algorithmId: 'demo-swap',
    texts: { values: '5, 2, 8, -3, 9' },
    seed: 4,
    stepNumber: 6,
  });
  expect(new URLSearchParams(search).has('fixtures')).toBe(true);
  const expected = {
    algorithmId: 'demo-swap',
    texts: { values: '5, 2, 8, -3, 9' },
    seed: 4,
    stepNumber: 6,
  };
  expect(parseUrlState(search)).toEqual(expected);
});
