import { expect, test } from '@playwright/test';
import { PlayerPage } from './player-page.js';

test('binary search, leftmost middle step at 1280px in light theme', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: 'light' });
  const player = new PlayerPage(page);
  await player.open('?alg=binary-search-leftmost&step=9');
  await expect(
    page.getByRole('group', {
      name: 'Binary search, leftmost, step 9 of 17',
    }),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath('middle-desktop-light.png'),
    fullPage: true,
  });
});
