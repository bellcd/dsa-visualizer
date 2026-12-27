import { expect, test } from '@playwright/test';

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
  await page.goto('/');
  await page
    .getByRole('combobox', { name: 'Algorithm' })
    .selectOption({ label: 'Binary search' });
  await expect(
    page.getByRole('group', { name: /^Binary search, step 1 of \d+$/ }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Binary search',
  );
});
