import { expect, type Page, test } from '@playwright/test';
import { reverseInPlaceDef } from '../src/algorithms/reverse-in-place.js';
import { trace } from '../src/trace/index.js';
import { randomInput } from '../src/ui/input-form.js';
import { PlayerPage } from './player-page.js';

const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 375, height: 667 };
const MIN_READABLE_PX = 11;
const DEFAULT_SEED = 1;
const BUBBLE_SORT = '?alg=bubble-sort-early-exit&step=14';

type Size = { width: number; height: number };

async function expectInView(page: Page, selector: string, size: Size) {
  const box = await page.locator(selector).first().boundingBox();
  if (box === null) throw new Error(`${selector} has no box`);
  expect({
    name: selector,
    inside:
      box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= size.width &&
      box.y + box.height <= size.height,
  }).toEqual({ name: selector, inside: true });
}

async function expectWorkbenchFits(
  page: Page,
  size: Size,
  currentLine: string,
) {
  const overflow = await page.evaluate(() => ({
    sideways: document.documentElement.scrollWidth - window.innerWidth,
    down: document.documentElement.scrollHeight - window.innerHeight,
  }));
  expect(overflow).toEqual({ sideways: 0, down: 0 });
  await expectInView(page, 'svg.step', size);
  await expectInView(page, currentLine, size);
  await expectInView(page, '[aria-label="Variables"]', size);
  await expectInView(page, '[aria-label="Playback"]', size);
}

async function smallestTextPx(page: Page): Promise<number> {
  return page.evaluate(() => {
    let smallest = Number.POSITIVE_INFINITY;
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    for (
      let node = walker.nextNode();
      node !== null;
      node = walker.nextNode()
    ) {
      const element = node.parentElement;
      if (element === null || (node.textContent ?? '').trim() === '') continue;
      if (element.getBoundingClientRect().width === 0) continue;
      let size = Number.parseFloat(getComputedStyle(element).fontSize);
      const svg = element.closest('svg');
      if (svg !== null) {
        const box = svg.getBoundingClientRect();
        const view = svg.viewBox.baseVal;
        size *= Math.min(box.width / view.width, box.height / view.height);
      }
      smallest = Math.min(smallest, size);
    }
    return smallest;
  });
}

test('at 1280×800 the chart, current line, variables and controls fit in every tab', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await page.setViewportSize(DESKTOP);
  await player.open(BUBBLE_SORT);
  const line = '[aria-current="step"]';
  await expectWorkbenchFits(page, DESKTOP, line);
  await player.tab('Input').click();
  await expectWorkbenchFits(page, DESKTOP, line);
  await player.tab('Stats').click();
  await expectWorkbenchFits(page, DESKTOP, line);
  await player.tab('Clarifying questions').click();
  await expectWorkbenchFits(page, DESKTOP, line);
  await player.tab('Complexity').click();
  await expectWorkbenchFits(page, DESKTOP, line);
});

test('at 375×667 the chart, current line, variables and controls fit in every tab', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await page.setViewportSize(PHONE);
  await player.open(BUBBLE_SORT);
  const line = '.current-line';
  await expectWorkbenchFits(page, PHONE, line);
  await player.tab('Explanation').click();
  await expectWorkbenchFits(page, PHONE, line);
  await player.tab('Input').click();
  await expectWorkbenchFits(page, PHONE, line);
  await player.tab('Stats').click();
  await expectWorkbenchFits(page, PHONE, line);
  await player.tab('Clarifying questions').click();
  await expectWorkbenchFits(page, PHONE, line);
  await player.tab('Complexity').click();
  await expectWorkbenchFits(page, PHONE, line);
});

test('at 375×667 the workbench fits with the input error showing', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await page.setViewportSize(PHONE);
  await player.open(BUBBLE_SORT);
  await player.tab('Input').click();
  await player.values.fill('x');
  await expect(player.error).toHaveText(
    'values[0] must be a whole number, got "x"',
  );
  const overflow = await page.evaluate(() => ({
    sideways: document.documentElement.scrollWidth - window.innerWidth,
    down: document.documentElement.scrollHeight - window.innerHeight,
  }));
  expect(overflow).toEqual({ sideways: 0, down: 0 });
  await expectInView(page, '[role="alert"]', PHONE);
  await expectInView(page, '[role="tablist"]', PHONE);
});

test('at 375px all text is at least 11px once the chart is scaled', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await page.setViewportSize(PHONE);
  await player.open(BUBBLE_SORT);
  expect(await smallestTextPx(page)).toBeGreaterThanOrEqual(MIN_READABLE_PX);
});

test('at 1280px all text is at least 11px once the chart is scaled', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await page.setViewportSize(DESKTOP);
  await player.open(BUBBLE_SORT);
  expect(await smallestTextPx(page)).toBeGreaterThanOrEqual(MIN_READABLE_PX);
});

test('in the dark theme the workbench fits at 375×667 and 1280×800', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize(PHONE);
  await player.open(BUBBLE_SORT);
  await expectWorkbenchFits(page, PHONE, '.current-line');
  await page.setViewportSize(DESKTOP);
  await expect(page.locator('.pseudocode')).toHaveCount(1);
  await expectWorkbenchFits(page, DESKTOP, '[aria-current="step"]');
});

test('on a phone, the full pseudocode is in a tab', async ({ page }) => {
  const player = new PlayerPage(page);
  await page.setViewportSize(PHONE);
  await player.open(BUBBLE_SORT);
  await player.tab('Explanation').click();
  await expect(page.locator('.pseudocode')).toHaveCount(0);
  await player.tab('Pseudocode').click();
  await expect(page.locator('.pseudocode .code-line')).toHaveCount(10);
});

test('on a phone, picking an algorithm, stepping forward and picking an edge case works', async ({
  page,
}) => {
  const player = new PlayerPage(page);
  const pickedStepCount = trace(
    reverseInPlaceDef,
    randomInput(reverseInPlaceDef.input, DEFAULT_SEED),
    DEFAULT_SEED,
  ).steps.length;
  const palindromeStepCount = trace(
    reverseInPlaceDef,
    { values: [3, 6, 9, 6, 3] },
    DEFAULT_SEED,
  ).steps.length;
  await page.setViewportSize(PHONE);
  await player.open('');
  await page
    .getByRole('combobox', { name: 'Algorithm' })
    .selectOption({ label: 'Reverse in place' });
  await expect(player.counter).toHaveText(`1 / ${pickedStepCount}`);
  await player.button('Forward').click();
  await expect(player.counter).toHaveText(`2 / ${pickedStepCount}`);
  await player.tab('Input').click();
  await page
    .getByRole('group', { name: 'Edge cases' })
    .getByRole('button', { name: 'Palindrome' })
    .click();
  await expect(player.values).toHaveValue('3, 6, 9, 6, 3');
  await expect(player.counter).toHaveText(`1 / ${palindromeStepCount}`);
});
