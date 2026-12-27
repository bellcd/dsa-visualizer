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

test('Reset returns to the first step', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('2');
  await player.button('Reset').click();
  await expect(player.counter).toHaveText('1 / 7');
});

test('Reset stops playback and keeps the input', async ({ page }) => {
  await page.clock.install();
  const player = new PlayerPage(page);
  const input = encodeURIComponent('{"values":"3, 1, 2, 4, 5"}');
  await player.open(`${DEMO_SWAP}&input=${input}`);
  await player.button('Play').click();
  await page.clock.runFor(2000);
  await expect(player.counter).not.toHaveText('1 / 7');
  await player.button('Reset').click();
  await expect(player.button('Play')).toBeVisible();
  await expect(player.counter).toHaveText('1 / 7');
  await page.clock.runFor(5000);
  await expect(player.counter).toHaveText('1 / 7');
  await expect(player.values).toHaveValue('3, 1, 2, 4, 5');
});

test('there is no First or Last button', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await expect(player.button('First')).toHaveCount(0);
  await expect(player.button('Last')).toHaveCount(0);
});

test('Back on the first step and Forward on the last step stay put', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.button('Back').click();
  await expect(player.counter).toHaveText('1 / 7');
  await player.scrubber.fill('6');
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
  await page.clock.runFor(2000);
  await player.button('Pause').click();
  await expect(player.button('Play')).toBeVisible();
  const paused = await player.counter.textContent();
  await page.clock.runFor(5000);
  await expect(player.counter).toHaveText(paused ?? '');
});

test('Play on the last step restarts from the first step', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('6');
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

test('the swap animates for 600 ms at 1× and for 150 ms at 4×', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.recordFlipDurations();
  await player.open(DEMO_SWAP);
  await player.scrubber.fill('1');
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('3 / 7');
  const durationsAt1x = await player.flipDurations();
  expect(durationsAt1x).toEqual([600, 600]);
  await player.speed.selectOption('4');
  await player.button('Back').click();
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('3 / 7');
  const durationsAt4x = await player.flipDurations();
  expect(durationsAt4x).toEqual([600, 600, 150, 150, 150, 150]);
});

test('range bands and their labels animate when their ranges change', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.recordAnimatedRanges();
  await player.open(
    `?alg=bubble-sort-early-exit&input=${encodeURIComponent('{"values":"2, 1"}')}&seed=1&step=10`,
  );
  await expect(player.counter).toHaveText('10 / 12');
  await page.keyboard.press('End');
  await expect
    .poll(() => player.animatedRanges())
    .toEqual([
      { part: 'range-band', range: 'sorted' },
      { part: 'range-band', range: 'unsorted' },
      { part: 'range-label', range: 'sorted' },
      { part: 'range-label', range: 'unsorted' },
    ]);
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

test('the URL carries alg, input, seed and step and restores them on reload', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(`${DEMO_SWAP}&seed=9&step=4`);
  await player.button('Forward').click();
  await expect(player.counter).toHaveText('5 / 7');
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

test('an invalid input in the URL shows its error on load', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  const input = encodeURIComponent('{"values":"1"}');
  await player.open(`${DEMO_SWAP}&input=${input}`);
  await expect(player.error).toHaveText(
    'values must hold exactly 5 items, got 1',
  );
  await expect(player.controls).toHaveCount(0);
});

test('an invalid input round-trips through a reload', async ({ page }) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await player.values.fill('5, 2');
  await expect.poll(() => player.queryParam('input')).toBe('{"values":"5, 2"}');
  await page.reload();
  await expect(player.values).toHaveValue('5, 2');
  await expect(player.error).toHaveText(
    'values must hold exactly 5 items, got 2',
  );
});

test('every step has a sentence, even when the algorithm gives no note', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open(DEMO_SWAP);
  await expect(player.sentence).toHaveText('Start with the input as given.');
  await player.scrubber.fill('2');
  await expect(player.sentence).toHaveText('Swap a[0] and a[1].');
});

test('the input error stays visible while another tab is open', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await player.open('?alg=reverse-in-place');
  await player.tab('Input').click();
  await player.values.fill('x');
  await player.tab('Explanation').click();
  await expect(player.error).toBeVisible();
});
