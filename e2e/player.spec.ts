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
  await player.open(`${DEMO_SWAP}&step=3`);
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
  await player.open(`${DEMO_SWAP}&step=7`);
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
  await player.open(`${DEMO_SWAP}&step=2`);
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
  await player.open(`${DEMO_SWAP}&step=2`);
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('3 / 7');
  const durations = await player.flipDurations();
  expect(durations).toEqual([]);
});

test('the arrow keys step back and forward', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(`${DEMO_SWAP}&step=3`);
  await expect(player.counter).toHaveText('3 / 7');
  await page.keyboard.press('ArrowRight');
  await expect(player.counter).toHaveText('4 / 7');
  await page.keyboard.press('ArrowLeft');
  await expect(player.counter).toHaveText('3 / 7');
});

test('Home and End jump to the first and last steps', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(`${DEMO_SWAP}&step=3`);
  await expect(player.counter).toHaveText('3 / 7');
  await page.keyboard.press('End');
  await expect(player.counter).toHaveText('7 / 7');
  await page.keyboard.press('Home');
  await expect(player.counter).toHaveText('1 / 7');
});

test('Space toggles play and pause', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await expect(player.counter).toHaveText('1 / 7');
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
  await player.open(`${DEMO_SWAP}&step=3`);
  await player.values.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(player.counter).toHaveText('3 / 7');
});

test('the URL carries alg, input, seed and step and restores them on reload', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(`${DEMO_SWAP}&seed=9&step=4`);
  await player.button('Forward').click();
  expect([
    player.queryParam('alg'),
    player.queryParam('input'),
    player.queryParam('seed'),
    player.queryParam('step'),
  ]).toEqual(['demo-swap', '{"values":"5, 2, 8, -3, 9"}', '9', '5']);
  await page.reload();
  await expect(player.counter).toHaveText('5 / 7');
  await expect(player.seed).toHaveValue('9');
  await expect(player.values).toHaveValue('5, 2, 8, -3, 9');
});

test('a URL with a custom input opens on that input and step', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  const input = encodeURIComponent('{"values":"3, 1, 2, 4, 5"}');
  await player.open(`${DEMO_SWAP}&input=${input}&step=6`);
  await expect(player.values).toHaveValue('3, 1, 2, 4, 5');
  await expect(player.counter).toHaveText('6 / 7');
  await expect(player.step).toContainText('4');
});

test('editing the input rewrites the URL and restarts at the first step', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(`${DEMO_SWAP}&step=4`);
  await player.values.fill('9, 8, 7, 6, 5');
  await expect(player.counter).toHaveText('1 / 7');
  await expect
    .poll(() => player.queryParam('input'))
    .toBe('{"values":"9, 8, 7, 6, 5"}');
  expect(player.queryParam('step')).toBe('1');
});

test('the wrong number of items shows an inline error and no player', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.values.fill('5, 2');
  await expect(player.error).toHaveText(
    'values must hold exactly 5 items, got 2',
  );
  await expect(player.player).toHaveCount(0);
});

test('text that is not a number shows an inline error and no player', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.values.fill('5, two, 8, -3, 9');
  await expect(player.error).toHaveText(
    'values[1] must be a whole number, got "two"',
  );
  await expect(player.player).toHaveCount(0);
});

test('a value outside the allowed range shows an inline error', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.values.fill('5, 2, 8, -3, 100');
  await expect(player.error).toHaveText(
    'values[4] must be an integer from -99 to 99, got 100',
  );
});

test('fixing an invalid input brings the player back', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.values.fill('5, 2');
  await player.values.fill('5, 2, 8, -3, 9');
  await expect(player.error).toHaveCount(0);
  await expect(player.counter).toHaveText('1 / 7');
});

test('an invalid input in the URL shows its error on load', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  const input = encodeURIComponent('{"values":"1"}');
  await player.open(`${DEMO_SWAP}&input=${input}`);
  await expect(player.error).toHaveText(
    'values must hold exactly 5 items, got 1',
  );
  await expect(player.player).toHaveCount(0);
});

test('Random shows its seed and fills the input from it', async ({ page }) => {
  const player = new PlayerPage(page);
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  await player.open(DEMO_SWAP);
  await player.button('Random').click();
  await expect(player.seed).toHaveValue('2147483648');
  await expect(player.values).toHaveValue('64, -10, 56, 2, 67');
  await expect(player.counter).toHaveText('1 / 7');
  expect(player.queryParam('seed')).toBe('2147483648');
});

test('the theme follows the system and the toggle overrides it', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await player.open(DEMO_SWAP);
  await expect(player.themeToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)',
  );
  await player.themeToggle.click();
  await expect(player.themeToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(20, 23, 28)',
  );
});

test('a dark system theme starts dark', async ({ page }) => {
  const player = new PlayerPage(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await player.open(DEMO_SWAP);
  await expect(player.themeToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(20, 23, 28)',
  );
});
