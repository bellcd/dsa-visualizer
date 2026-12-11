import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { DEMO_SWAP, PlayerPage } from './player-page.js';

const desktop = { name: 'desktop', width: 1280, height: 900 };
const mobile = { name: 'mobile', width: 390, height: 844 };

async function screenshotSteps(
  page: Page,
  testInfo: TestInfo,
  viewport: { name: string; width: number; height: number },
  colorScheme: 'light' | 'dark',
) {
  await page.setViewportSize({
    width: viewport.width,
    height: viewport.height,
  });
  await page.emulateMedia({ colorScheme });
  const player = new PlayerPage(page);
  const steps = [
    { label: 'first', number: 1 },
    { label: 'middle', number: 4 },
    { label: 'last', number: 7 },
  ];
  for (const { label, number } of steps) {
    await player.open(`${DEMO_SWAP}&step=${number}`);
    await expect(player.step).toHaveAttribute(
      'aria-label',
      `Demo: swap, step ${number} of 7`,
    );
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    await page.screenshot({
      path: testInfo.outputPath(`${label}-${viewport.name}-${colorScheme}.png`),
      fullPage: true,
    });
  }
}

test('demo-swap first, middle and last steps at 1280px in light theme fit without horizontal scroll', async ({
  page,
}, testInfo) => {
  await screenshotSteps(page, testInfo, desktop, 'light');
});

test('demo-swap first, middle and last steps at 1280px in dark theme fit without horizontal scroll', async ({
  page,
}, testInfo) => {
  await screenshotSteps(page, testInfo, desktop, 'dark');
});

test('demo-swap first, middle and last steps at 390px in light theme fit without horizontal scroll', async ({
  page,
}, testInfo) => {
  await screenshotSteps(page, testInfo, mobile, 'light');
});

test('demo-swap first, middle and last steps at 390px in dark theme fit without horizontal scroll', async ({
  page,
}, testInfo) => {
  await screenshotSteps(page, testInfo, mobile, 'dark');
});
