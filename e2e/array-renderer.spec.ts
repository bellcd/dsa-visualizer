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

test('insertion-sort-swaps middle step at 1280px in light theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: desktop.width, height: desktop.height });
  await page.emulateMedia({ colorScheme: 'light' });
  const player = new PlayerPage(page);
  await player.open('?alg=insertion-sort-swaps&step=32');
  await expect(
    page.locator(
      '[role="group"][aria-label^="Insertion sort, adjacent swaps, step 32 of"]',
    ),
  ).toBeVisible();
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
