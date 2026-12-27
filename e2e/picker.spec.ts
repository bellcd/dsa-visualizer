import { expect, test } from '@playwright/test';
import { binarySearchDef } from '../src/algorithms/binary-search.js';
import { trace } from '../src/trace/index.js';

test('picker lists the algorithms and the demo-swap fixture under ?fixtures', async ({
  page,
}, testInfo) => {
  await page.goto('/?fixtures');
  const picker = page.getByRole('combobox', { name: 'Algorithm' });
  await expect(picker.getByRole('option')).toHaveText([
    'Reverse in place',
    'Binary search',
    'Linear search',
    'Bubble sort, early exit',
    'Pair sum, two pointers',
    'Insertion sort, adjacent swaps',
    'Permutations, backtracking',
    'Demo: swap',
    'Demo: off the end',
  ]);
  await page.screenshot({ path: testInfo.outputPath('picker.png') });
});

test('picker hides the fixtures without ?fixtures', async ({ page }) => {
  await page.goto('/');
  const picker = page.getByRole('combobox', { name: 'Algorithm' });
  const groups = await picker
    .locator('optgroup')
    .evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('label')),
    );
  expect(groups).toEqual(['Algorithms']);
});

test('picking an algorithm in the dropdown switches to it', async ({
  page,
}) => {
  const { defaultInput } = binarySearchDef;
  if (defaultInput === undefined) throw new Error('No default input');
  const stepCount = trace(binarySearchDef, defaultInput, 1).steps.length;
  const label = `Binary search, step 1 of ${stepCount}`;
  await page.goto('/');
  await page
    .getByRole('combobox', { name: 'Algorithm' })
    .selectOption({ label: 'Binary search' });
  await expect(page.getByRole('group', { name: label })).toHaveAttribute(
    'aria-label',
    label,
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Binary search',
  );
});
