import { expect, test } from '@playwright/test';

const LIGHT_BACKGROUND = 'rgb(255, 255, 255)';
const DARK_BACKGROUND = 'rgb(20, 23, 28)';

test('theme follows a light system theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Dark theme' }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    LIGHT_BACKGROUND,
  );
});

test('theme toggle overrides a light system theme with dark', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    DARK_BACKGROUND,
  );
});

test('theme toggle overrides a dark system theme with light', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    LIGHT_BACKGROUND,
  );
});

test('a dark system theme starts dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(
    page.getByRole('button', { name: 'Dark theme' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    DARK_BACKGROUND,
  );
});
