import { expect, test } from '@playwright/test';
import { PlayerPage } from './player-page.js';

test('linear search middle step at 1280px in light theme', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: 'light' });
  const player = new PlayerPage(page);
  await player.open('?alg=linear-search&step=6');
  await expect(player.linearSearchStep).toHaveAttribute(
    'aria-label',
    'Linear search, step 6 of 12',
  );
  await page.screenshot({
    path: testInfo.outputPath('linear-search-middle-desktop-light.png'),
    fullPage: true,
  });
});
