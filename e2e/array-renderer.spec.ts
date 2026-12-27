import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { DEMO_SWAP, PlayerPage } from './player-page.js';

const desktop = { name: 'desktop', width: 1280, height: 900 };
const mobile = { name: 'mobile', width: 390, height: 844 };

async function screenshotStep(
  page: Page,
  testInfo: TestInfo,
  viewport: { name: string; width: number; height: number },
  colorScheme: 'light' | 'dark',
  step: { label: string; number: number },
) {
  await page.setViewportSize({
    width: viewport.width,
    height: viewport.height,
  });
  await page.emulateMedia({ colorScheme });
  const player = new PlayerPage(page);
  await player.open(`${DEMO_SWAP}&step=${step.number}`);
  await expect(player.step).toHaveAttribute(
    'aria-label',
    `Demo: swap, step ${step.number} of 7`,
  );
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({
    path: testInfo.outputPath(
      `${step.label}-${viewport.name}-${colorScheme}.png`,
    ),
    fullPage: true,
  });
}

test('demo-off-end draws the pointer in a slot past the last bar without horizontal scroll', async ({
  page,
}, testInfo) => {
  const player = new PlayerPage(page);
  await player.open('?fixtures&alg=demo-off-end&step=4');
  const step = page.getByRole('group', {
    name: 'Demo: off the end, step 4 of 4',
  });
  const pointer = step.locator('.pointer.out-of-bounds');
  await expect(pointer).toHaveAttribute('data-at', '3');
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({
    path: testInfo.outputPath('off-end-pointer.png'),
    fullPage: true,
  });
});

test('demo-swap first, middle and last steps at 1280px in light theme fit without horizontal scroll', async ({
  page,
}, testInfo) => {
  await screenshotStep(page, testInfo, desktop, 'light', {
    label: 'first',
    number: 1,
  });
  await screenshotStep(page, testInfo, desktop, 'light', {
    label: 'middle',
    number: 4,
  });
  await screenshotStep(page, testInfo, desktop, 'light', {
    label: 'last',
    number: 7,
  });
});

test('demo-swap first, middle and last steps at 1280px in dark theme fit without horizontal scroll', async ({
  page,
}, testInfo) => {
  await screenshotStep(page, testInfo, desktop, 'dark', {
    label: 'first',
    number: 1,
  });
  await screenshotStep(page, testInfo, desktop, 'dark', {
    label: 'middle',
    number: 4,
  });
  await screenshotStep(page, testInfo, desktop, 'dark', {
    label: 'last',
    number: 7,
  });
});

test('demo-swap first, middle and last steps at 390px in light theme fit without horizontal scroll', async ({
  page,
}, testInfo) => {
  await screenshotStep(page, testInfo, mobile, 'light', {
    label: 'first',
    number: 1,
  });
  await screenshotStep(page, testInfo, mobile, 'light', {
    label: 'middle',
    number: 4,
  });
  await screenshotStep(page, testInfo, mobile, 'light', {
    label: 'last',
    number: 7,
  });
});

test('demo-swap first, middle and last steps at 390px in dark theme fit without horizontal scroll', async ({
  page,
}, testInfo) => {
  await screenshotStep(page, testInfo, mobile, 'dark', {
    label: 'first',
    number: 1,
  });
  await screenshotStep(page, testInfo, mobile, 'dark', {
    label: 'middle',
    number: 4,
  });
  await screenshotStep(page, testInfo, mobile, 'dark', {
    label: 'last',
    number: 7,
  });
});

test('reverse-in-place middle step at 1280px in light theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: desktop.width, height: desktop.height });
  await page.emulateMedia({ colorScheme: 'light' });
  const player = new PlayerPage(page);
  await player.open('?alg=reverse-in-place&step=2');
  await expect(
    page.locator('[role="group"][aria-label^="Reverse in place, step 2 of"]'),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({
    path: testInfo.outputPath('reverse-in-place-middle-desktop-light.png'),
    fullPage: true,
  });
});

test('pair-sum-two-pointers middle step at 1280px in light theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: desktop.width, height: desktop.height });
  await page.emulateMedia({ colorScheme: 'light' });
  const player = new PlayerPage(page);
  await player.open('?alg=pair-sum-two-pointers&step=20');
  await expect(player.counter).toHaveText('20 / 39');
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({
    path: testInfo.outputPath('pair-sum-two-pointers-middle-desktop-light.png'),
    fullPage: true,
  });
});

test('insertion-sort-swaps middle step at 1280px in light theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: desktop.width, height: desktop.height });
  await page.emulateMedia({ colorScheme: 'light' });
  const player = new PlayerPage(page);
  await player.open('?alg=insertion-sort-swaps&step=33');
  await expect(player.counter).toHaveText('33 / 66');
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({
    path: testInfo.outputPath('insertion-sort-swaps-middle-desktop-light.png'),
    fullPage: true,
  });
});

test('bubble-sort-early-exit middle step at 1280px in light theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: desktop.width, height: desktop.height });
  await page.emulateMedia({ colorScheme: 'light' });
  const player = new PlayerPage(page);
  await player.open('?alg=bubble-sort-early-exit&step=57');
  await expect(player.counter).toHaveText('57 / 113');
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({
    path: testInfo.outputPath(
      'bubble-sort-early-exit-middle-desktop-light.png',
    ),
    fullPage: true,
  });
});

const BUBBLE_SORT_END_INPUT =
  '{"values":"85, 17, 56, 6, 83, -17, -39, 80, -85"}';

function bubbleSortAt(input: string, step: number) {
  return `?alg=bubble-sort-early-exit&input=${encodeURIComponent(input)}&seed=1&step=${step}`;
}

test('bubble sort keeps the end pointer label inside the drawing on step 5', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(bubbleSortAt(BUBBLE_SORT_END_INPUT, 5));
  const label = page.locator('.pointer[data-pointer="end"] .pointer-label');
  await expect(label).toHaveText('end');
  const drawing = await page.locator('svg.step').boundingBox();
  const box = await label.boundingBox();
  if (drawing === null || box === null) throw new Error('nothing drawn');
  expect(box.x + box.width).toBeLessThanOrEqual(drawing.x + drawing.width);
});

function countingValues(count: number) {
  return Array.from({ length: count }, (_, index) => index + 1).join(', ');
}

function binarySearchBelowAll(count: number) {
  const input = JSON.stringify({ values: countingValues(count), target: '0' });
  return `?alg=binary-search&input=${encodeURIComponent(input)}&seed=1&step=9999`;
}

async function expectPointerInsideDrawing(page: Page, pointer: string) {
  const drawing = await page.locator('svg.step').boundingBox();
  const group = page.locator(`.pointer[data-pointer="${pointer}"]`);
  await expect(group).toHaveCount(1);
  const label = await group.locator('.pointer-label').boundingBox();
  const arrow = await group.locator('.arrow').boundingBox();
  if (drawing === null || label === null || arrow === null) {
    throw new Error('nothing drawn');
  }
  const right = drawing.x + drawing.width;
  expect(label.x).toBeGreaterThanOrEqual(drawing.x);
  expect(label.x + label.width).toBeLessThanOrEqual(right);
  const arrowHalfStrokeWidth = 1;
  expect(arrow.x - arrowHalfStrokeWidth).toBeGreaterThanOrEqual(drawing.x);
  expect(arrow.x + arrow.width + arrowHalfStrokeWidth).toBeLessThanOrEqual(
    right,
  );
}

test('a 1-item array keeps the end pointer at n inside the drawing', async ({
  page,
}) => {
  await new PlayerPage(page).open(bubbleSortAt('{"values":"7"}', 2));
  await expectPointerInsideDrawing(page, 'end');
});

test('a 9-item array keeps the end pointer at n inside the drawing', async ({
  page,
}) => {
  await new PlayerPage(page).open(bubbleSortAt(BUBBLE_SORT_END_INPUT, 5));
  await expectPointerInsideDrawing(page, 'end');
});

test('a 64-item array keeps the end pointer at n inside the drawing', async ({
  page,
}) => {
  const input = JSON.stringify({ values: countingValues(64) });
  await new PlayerPage(page).open(bubbleSortAt(input, 2));
  await expectPointerInsideDrawing(page, 'end');
});

test('a 1-item array keeps the hi pointer at -1 inside the drawing', async ({
  page,
}) => {
  await new PlayerPage(page).open(binarySearchBelowAll(1));
  await expectPointerInsideDrawing(page, 'hi');
});

test('a 9-item array keeps the hi pointer at -1 inside the drawing', async ({
  page,
}) => {
  await new PlayerPage(page).open(binarySearchBelowAll(9));
  await expectPointerInsideDrawing(page, 'hi');
});

test('a 64-item array keeps the hi pointer at -1 inside the drawing', async ({
  page,
}) => {
  await new PlayerPage(page).open(binarySearchBelowAll(64));
  await expectPointerInsideDrawing(page, 'hi');
});
