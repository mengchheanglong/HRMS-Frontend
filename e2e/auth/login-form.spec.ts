import { expect, test } from '@playwright/test';

test('Sign-in fields validate and password visibility stays under user control', async ({
  page,
}) => {
  await page.route('**/api/v1/auth/refresh', (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByLabel('Username or email')).toBeFocused();
  await expect(page.getByText('Enter your password.')).toBeVisible();
  const password = page.getByLabel(/^Password\b/);
  await password.fill('sample');
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue('sample');
});
