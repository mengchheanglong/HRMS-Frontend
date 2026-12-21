import { expect, Page, test } from '@playwright/test';

const PASSWORD = process.env['DEMO_PASSWORD'] ?? '';

async function signIn(page: Page, username: string, password = PASSWORD): Promise<void> {
  await page.getByLabel('Username or email').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test.beforeAll(() => {
  expect(PASSWORD, 'Set DEMO_PASSWORD to the value the backend uses').not.toBe('');
});

test('AUTH-01 signs in, stays signed in after a reload, and signs out', async ({ page }) => {
  await page.goto('/leave/balances');
  await expect(page).toHaveURL(/\/login\?returnUrl=/);
  await signIn(page, 'hr');
  await expect(page.getByRole('heading', { level: 1, name: 'Leave balances' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Leave balances' })).toBeVisible();

  await page.getByRole('button', { name: 'Open the account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  await page.goto('/leave/balances');
  await expect(page).toHaveURL(/\/login/);
});

test('AUTH-01 explains a wrong password and keeps the username', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByText('Fields marked * are required.')).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Enter your username or email.')).toBeVisible();
  await expect(page.getByLabel('Username or email')).toBeFocused();
  await signIn(page, 'nobody', 'wrong-password');
  await expect(page.getByRole('alert')).toContainText('incorrect');
  await expect(page.getByLabel('Username or email')).toHaveValue('nobody');
});

test('NFR-02 an employee sees no payroll menu and cannot open payroll directly', async ({
  page,
}) => {
  await page.goto('/payroll');
  await signIn(page, 'employee');
  await expect(
    page.getByRole('heading', { level: 1, name: 'You do not have access' }),
  ).toBeVisible();
  const menu = page.getByRole('button', { name: 'Open the menu' });
  if (await menu.isVisible()) {
    await menu.click();
  }
  await expect(page.getByRole('link', { name: 'My payslips' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Payroll', exact: true })).toHaveCount(0);
});
