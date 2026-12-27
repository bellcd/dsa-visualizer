import { expect, test } from 'vitest';
import { demoSwapDef } from '../algorithms/fixtures/demo-swap.js';
import { trace } from '../trace/index.js';
import {
  barGeometry,
  layoutStep,
  pointerLabelX,
  slotX,
} from './step-layout.js';
import { traceFacts } from './trace-facts.js';

const demoTrace = trace(demoSwapDef, { values: [5, 2, -8, 1, 12] });

function firstArrayLayout() {
  const step = demoTrace.steps[0];
  if (step === undefined) throw new Error('demo trace has no steps');
  const { arrays } = layoutStep({
    step,
    facts: traceFacts(demoTrace),
    phone: false,
  });
  const [layout] = arrays;
  if (layout === undefined) throw new Error('demo trace has no array');
  return layout;
}

test('layoutStep places slots one slot width apart', () => {
  const layout = firstArrayLayout();
  expect([slotX(layout, 0), slotX(layout, 1), layout.slotWidth]).toEqual([
    24, 96, 72,
  ]);
});

test('layoutStep puts the baseline below the tallest positive bar', () => {
  expect(firstArrayLayout().baselineY).toBe(196);
});

test('barGeometry stands a positive bar on the baseline', () => {
  const layout = firstArrayLayout();
  const item = layout.items[4];
  if (item === undefined) throw new Error('missing item');
  expect(barGeometry(layout, item, 4)).toEqual({
    x: 322.8,
    y: 76,
    height: 120,
    negative: false,
  });
});

test('barGeometry hangs a negative bar from the baseline', () => {
  const layout = firstArrayLayout();
  const item = layout.items[2];
  if (item === undefined) throw new Error('missing item');
  expect(barGeometry(layout, item, 2)).toEqual({
    x: 178.8,
    y: 196,
    height: 80,
    negative: true,
  });
});

function layoutOfItems(count: number) {
  const items = Array.from({ length: count }, (_, id) => ({ id, value: id }));
  const step = demoTrace.steps[0];
  if (step === undefined) throw new Error('demo trace has no steps');
  const { arrays } = layoutStep({
    step: { ...step, state: { a: { kind: 'array', items } } },
    facts: traceFacts(demoTrace),
    phone: false,
  });
  const [layout] = arrays;
  if (layout === undefined) throw new Error('no array');
  return layout;
}

test('pointerLabelX keeps a three-letter label past the end of 9 items inside the drawing', () => {
  expect(pointerLabelX(layoutOfItems(9), 9, 'end')).toBe(622.35);
});

test('pointerLabelX keeps a three-letter label before the start of 64 items inside the drawing', () => {
  expect(pointerLabelX(layoutOfItems(64), -1, 'end')).toBe(19.375);
});

test('pointerLabelX leaves a label that already fits on its pointer', () => {
  expect(pointerLabelX(layoutOfItems(5), 2, 'end')).toBe(204);
});

function valueLabelStrideOf64Items(params: { phone: boolean }) {
  const items = Array.from({ length: 64 }, (_, id) => ({ id, value: id }));
  const step = demoTrace.steps[0];
  if (step === undefined) throw new Error('demo trace has no steps');
  const { arrays } = layoutStep({
    step: { ...step, state: { a: { kind: 'array', items } } },
    facts: traceFacts(demoTrace),
    phone: params.phone,
  });
  return arrays[0]?.valueLabelStride;
}

test('layoutStep on a phone draws every 4th value label of 64 items', () => {
  expect(valueLabelStrideOf64Items({ phone: true })).toBe(4);
});

test('layoutStep on desktop draws every value label of 64 items', () => {
  expect(valueLabelStrideOf64Items({ phone: false })).toBe(1);
});
