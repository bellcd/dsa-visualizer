import { expect, test } from '@playwright/test';

const TRACE_LABEL = 'Demo: swap, step 1 of 7';

test.beforeEach(async ({ page }) => {
  await page.goto('/?fixtures&alg=demo-swap');
});

test('input form starts with the default input and its trace', async ({
  page,
}) => {
  await expect(page.getByRole('textbox', { name: 'values' })).toHaveValue(
    '5, 2, 8, -3, 9',
  );
  await expect(page.getByRole('group', { name: TRACE_LABEL })).toBeVisible();
});

test('the dropdown shows the current algorithm', async ({ page }) => {
  await expect(page.getByRole('combobox', { name: 'Algorithm' })).toHaveValue(
    'demo-swap',
  );
});

test('the wrong number of items shows an inline error and no trace', async ({
  page,
}) => {
  await page.getByRole('textbox', { name: 'values' }).fill('5, 2');
  await expect(page.getByRole('alert')).toHaveText(
    'values must hold exactly 5 items, got 2',
  );
  await expect(page.getByRole('group', { name: TRACE_LABEL })).toHaveCount(0);
});

test('text that is not a number shows an inline error and no trace', async ({
  page,
}) => {
  await page.getByRole('textbox', { name: 'values' }).fill('5, x, 8, 1, 9');
  await expect(page.getByRole('alert')).toHaveText(
    'values[1] must be a whole number, got "x"',
  );
  await expect(page.getByRole('group', { name: TRACE_LABEL })).toHaveCount(0);
});

test('a value out of range shows an inline error and no trace', async ({
  page,
}) => {
  await page.getByRole('textbox', { name: 'values' }).fill('5, 2, 8, 1, 100');
  await expect(page.getByRole('alert')).toHaveText(
    'values[4] must be an integer from -99 to 99, got 100',
  );
  await expect(page.getByRole('group', { name: TRACE_LABEL })).toHaveCount(0);
});

test('fixing an invalid input brings the trace back', async ({ page }) => {
  const values = page.getByRole('textbox', { name: 'values' });
  await values.fill('5, 2');
  await expect(page.getByRole('alert')).toHaveCount(1);
  await values.fill('5, 2, 8, 1, 9');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('group', { name: TRACE_LABEL })).toBeVisible();
});

test('Random shows its seed and fills the form from it', async ({ page }) => {
  const values = page.getByRole('textbox', { name: 'values' });
  await page.getByRole('spinbutton', { name: 'Seed' }).fill('1');
  await page.getByRole('button', { name: 'Random' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Seed' })).not.toHaveValue(
    '1',
  );
  await expect(values).not.toHaveValue('5, 2, 8, -3, 9');
  // NOTE: a random input can take a different number of steps.
  await expect(
    page.getByRole('group', { name: /^Demo: swap, step 1 of \d+$/ }),
  ).toBeVisible();
});

test('an edge case button fills the form with that case and starts from the first step', async ({
  page,
}) => {
  await page.goto('/?alg=reverse-in-place');
  await page.getByRole('tab', { name: 'Input', exact: true }).click();
  const edgeCases = page.getByRole('group', { name: 'Edge cases' });
  await edgeCases.getByRole('button', { name: 'Palindrome' }).click();
  await expect(page.getByRole('textbox', { name: 'values' })).toHaveValue(
    '3, 6, 9, 6, 3',
  );
  await expect(
    page.getByRole('group', { name: /^Reverse in place, step 1 of \d+$/ }),
  ).toBeVisible();
});

test('typing through a value that is invalid partway keeps the focus in the field', async ({
  page,
}) => {
  await page.goto('/?alg=reverse-in-place');
  await page.getByRole('tab', { name: 'Input', exact: true }).click();
  const values = page.getByRole('textbox', { name: 'values' });
  await values.fill('3');
  await values.press('End');
  await page.keyboard.type(', -7');
  await expect(values).toHaveValue('3, -7');
});
