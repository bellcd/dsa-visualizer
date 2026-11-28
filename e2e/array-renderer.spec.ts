import { expect, test } from '@playwright/test';

const WIDTHS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];
const SCHEMES = ['light', 'dark'] as const;

for (const { name, width, height } of WIDTHS) {
  for (const colorScheme of SCHEMES) {
    test(`demo-swap step 0 at ${width}px in ${colorScheme} theme fits without horizontal scroll`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme });
      await page.goto('/');
      await expect(
        page.getByRole('img', { name: 'Demo: swap, step 1 of 7' }),
      ).toHaveAttribute('aria-label', 'Demo: swap, step 1 of 7');
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
      await page.screenshot({
        path: testInfo.outputPath(`step-0-${name}-${colorScheme}.png`),
        fullPage: true,
      });
    });
  }
}
