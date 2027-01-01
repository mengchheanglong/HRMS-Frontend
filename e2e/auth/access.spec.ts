import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test.use({ trace: 'off' });

test('AUTH-02, AUTH-03 and AUTH-05 manage an account and revoke its sessions', async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const demoPassword = process.env['DEMO_PASSWORD'] ?? '';
  expect(demoPassword, 'Set DEMO_PASSWORD to the value the backend uses').not.toBe('');
  const username = `auth-${randomUUID().slice(0, 12)}`;

  await page.goto('/admin/users');
  await page.getByLabel('Username or email').fill('admin');
  await page.getByLabel(/^Password\b/).fill(demoPassword);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'New account' }).click();
  await page.getByRole('heading', { name: 'New user account' }).waitFor();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('textbox', { name: 'Username' })).toBeFocused();
  await page.getByRole('textbox', { name: 'Username' }).fill(username);
  await page.getByRole('textbox', { name: 'Email' }).fill(`${username}@test.example`);
  await page.getByRole('combobox', { name: 'Roles' }).click();
  await page.getByRole('option', { name: 'Employee', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Create account' }).click();

  const passwordDialog = page.getByRole('dialog', { name: 'Temporary password' });
  await expect(passwordDialog).toBeVisible();
  const temporaryPassword = await passwordDialog.locator('code').innerText();
  await passwordDialog.getByRole('button', { name: 'Done' }).click();
  await expect(passwordDialog).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: username })).toBeVisible();

  const updatedEmail = `${username}@updated.example`;
  await page.getByRole('textbox', { name: 'Email' }).fill(updatedEmail);
  await page.getByRole('button', { name: 'Save account details' }).click();
  await expect(page.getByText('Account details saved.')).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Breadcrumb' })
    .getByRole('link', { name: 'User accounts' })
    .click();
  await page.getByRole('textbox', { name: 'Search username or email' }).fill(updatedEmail);
  await expect(
    page.getByText(updatedEmail, { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: username, exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Email' })).toHaveValue(updatedEmail);

  await page.getByRole('combobox', { name: 'Roles' }).click();
  const setupRole = page.getByRole('option', { name: 'HR: setup', exact: true });
  await expect(setupRole).toBeDisabled();
  await page.getByRole('option', { name: 'HR officer', exact: true }).click();
  await setupRole.click();
  await page.keyboard.press('Escape');
  const roleWrite = page.waitForRequest(
    (request) => request.method() === 'PUT' && /\/users\/[^/]+\/roles$/.test(request.url()),
  );
  await page.getByRole('button', { name: 'Save roles' }).click();
  const { roles } = (await roleWrite).postDataJSON() as { roles: string[] };
  expect(roles.sort()).toEqual(['EMPLOYEE', 'HR_OFFICER', 'HR_SETUP']);
  await expect(page.getByText('Roles saved.')).toBeVisible();

  const other = await browser.newContext();
  try {
    const user = await other.newPage();
    await user.goto('/login');
    await user.getByLabel('Username or email').fill(username);
    await user.getByLabel(/^Password\b/).fill(temporaryPassword);
    await user.getByRole('button', { name: 'Sign in' }).click();
    await expect(user).toHaveURL(/\/change-password/);
    await user.getByLabel('Current password').fill(temporaryPassword);
    const replacement = `Acceptance-${randomUUID()}`;
    await user.getByLabel('New password', { exact: true }).fill(replacement);
    await user.getByLabel('Repeat new password').fill(replacement);
    await user.getByRole('button', { name: 'Change password' }).click();
    await expect(user).toHaveURL(/\/home/);

    await page.getByRole('button', { name: 'Deactivate account' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Deactivate account' }).click();
    await expect(page.getByText('Deactivated', { exact: true })).toBeVisible();
    await user.reload();
    await expect(user).toHaveURL(/\/login/);

    await page.getByRole('button', { name: 'Activate account' }).click();
    await expect(page.getByText('Active', { exact: true })).toBeVisible();

    await user.getByLabel('Username or email').fill(updatedEmail);
    await user.getByLabel(/^Password\b/).fill(replacement);
    await user.getByRole('button', { name: 'Sign in' }).click();
    await expect(user).toHaveURL(/\/home/);

    await page.getByRole('button', { name: 'Reset password' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Reset password' }).click();
    await expect(passwordDialog).toBeVisible();
    const resetPassword = await passwordDialog.locator('code').innerText();
    await passwordDialog.getByRole('button', { name: 'Done' }).click();
    await expect(passwordDialog).toHaveCount(0);
    await expect(page.getByText('Password reset.')).toBeVisible();

    await user.reload();
    await expect(user).toHaveURL(/\/login/);
    await user.getByLabel('Username or email').fill(username);
    await user.getByLabel(/^Password\b/).fill(replacement);
    await user.getByRole('button', { name: 'Sign in' }).click();
    await expect(user.getByRole('alert')).toContainText('incorrect');
    await user.getByLabel(/^Password\b/).fill(resetPassword);
    await user.getByRole('button', { name: 'Sign in' }).click();
    await expect(user).toHaveURL(/\/change-password/);
  } finally {
    await other.close();
  }
});
