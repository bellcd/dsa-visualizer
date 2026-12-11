import { expect, test } from '@playwright/test';
import { DEMO_SWAP, PlayerPage } from './player-page.js';

test('Forward and Back move one step and update the counter', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await expect(player.counter).toHaveText('1 / 7');
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('2 / 7');
  await player.button('Back').click();
  await expect(player.counter).toHaveText('1 / 7');
});

test('First and Last jump to the ends of the trace', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('2');
  await player.button('Last').click();
  await expect(player.counter).toHaveText('7 / 7');
  await player.button('First').click();
  await expect(player.counter).toHaveText('1 / 7');
});

test('Back on the first step and Forward on the last step stay put', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.button('Back').click();
  await expect(player.counter).toHaveText('1 / 7');
  await player.button('Last').click();
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('7 / 7');
});

test('the scrubber jumps to the step it is set to', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('4');
  await expect(player.counter).toHaveText('5 / 7');
  await expect(player.step).toHaveAttribute(
    'aria-label',
    'Demo: swap, step 5 of 7',
  );
});

test('Play advances through the steps, stops on the last one and offers Play again', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.speed.selectOption('4');
  await player.button('Play').click();
  await expect(player.button('Pause')).toBeVisible();
  await expect(player.counter).toHaveText('7 / 7');
  await expect(player.button('Play')).toBeVisible();
});

test('Pause stops playback where it is', async ({ page }) => {
  await page.clock.install();
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.button('Play').click();
  await page.clock.runFor(1500);
  await player.button('Pause').click();
  await expect(player.button('Play')).toBeVisible();
  const paused = await player.counter.textContent();
  await page.clock.runFor(5000);
  await expect(player.counter).toHaveText(paused ?? '');
});

test('Play on the last step restarts from the first step', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.button('Last').click();
  await player.button('Play').click();
  await expect(player.counter).not.toHaveText('7 / 7');
});

test('the speed menu offers 0.5×, 1×, 2× and 4×', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await expect(player.speed.getByRole('option')).toHaveText([
    '0.5×',
    '1×',
    '2×',
    '4×',
  ]);
});

test('the swap animates for 200 ms at 1× and for 50 ms at 4×', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.recordFlipDurations();
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('1');
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('3 / 7');
  const durationsAt1x = await player.flipDurations();
  expect(durationsAt1x).toEqual([200, 200]);
  await player.speed.selectOption('4');
  await player.button('Back').click();
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('3 / 7');
  const durationsAt4x = await player.flipDurations();
  expect(durationsAt4x).toEqual([200, 200, 50, 50, 50, 50]);
});

test('nothing animates under prefers-reduced-motion', async ({ page }) => {
  const player = new PlayerPage(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await player.recordFlipDurations();
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('1');
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('3 / 7');
  const durations = await player.flipDurations();
  expect(durations).toEqual([]);
});

test('the arrow keys step back and forward', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('2');
  await player.step.click();
  await page.keyboard.press('ArrowRight');
  await expect(player.counter).toHaveText('4 / 7');
  await page.keyboard.press('ArrowLeft');
  await expect(player.counter).toHaveText('3 / 7');
});

test('Home and End jump to the first and last steps', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('2');
  await player.step.click();
  await page.keyboard.press('End');
  await expect(player.counter).toHaveText('7 / 7');
  await page.keyboard.press('Home');
  await expect(player.counter).toHaveText('1 / 7');
});

test('Space toggles play and pause', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.step.click();
  await page.keyboard.press('Space');
  await expect(player.button('Pause')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(player.button('Play')).toBeVisible();
});

test('the keys keep working after a control button was clicked', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.button('Forward').click();
  await page.keyboard.press('ArrowRight');
  await expect(player.counter).toHaveText('3 / 7');
});

test('the keys edit text instead of stepping while the input has focus', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('2');
  await player.values.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(player.counter).toHaveText('3 / 7');
});

test('editing the input restarts at the first step', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('3');
  await expect(player.counter).toHaveText('4 / 7');
  await player.values.fill('9, 8, 7, 6, 5');
  await expect(player.counter).toHaveText('1 / 7');
});
