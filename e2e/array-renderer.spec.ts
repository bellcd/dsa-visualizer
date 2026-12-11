import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function checkStepZero(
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
  await page.goto('/?fixtures');
  await expect(
    page.getByRole('group', { name: 'Demo: swap, step 1 of 7' }),
  ).toHaveAttribute('aria-label', 'Demo: swap, step 1 of 7');
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({
    path: testInfo.outputPath(`step-0-${viewport.name}-${colorScheme}.png`),
    fullPage: true,
  });
}

const desktop = { name: 'desktop', width: 1280, height: 900 };
const mobile = { name: 'mobile', width: 390, height: 844 };

test('demo-swap step 0 at 1280px in light theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await checkStepZero(page, testInfo, desktop, 'light');
});

test('demo-swap step 0 at 1280px in dark theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await checkStepZero(page, testInfo, desktop, 'dark');
});

test('demo-swap step 0 at 390px in light theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await checkStepZero(page, testInfo, mobile, 'light');
});

test('demo-swap step 0 at 390px in dark theme fits without horizontal scroll', async ({
  page,
}, testInfo) => {
  await checkStepZero(page, testInfo, mobile, 'dark');
});
