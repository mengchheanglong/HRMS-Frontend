import { Browser, expect, Page, test } from '@playwright/test';

const PASSWORD = process.env['DEMO_PASSWORD'] ?? '';

async function openAs(browser: Browser, username: string, path: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(path);
  await page.getByLabel('Username or email').fill(username);
  await page.getByLabel(/^Password\b/).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  return page;
}

test.beforeAll(() => {
  expect(PASSWORD, 'Set DEMO_PASSWORD to the value the backend uses').not.toBe('');
});

test('FR-HRMS-14-03 an HR request goes from submit to download', async ({ browser }) => {
  // The subject makes this run's request easy to find.
  const subject = `Letter ${Date.now()}`;

  const employee = await openAs(browser, 'employee', '/me/requests');
  await employee.getByRole('button', { name: 'New request' }).click();
  const form = employee.getByRole('dialog');
  await form.getByRole('combobox', { name: 'Category' }).click();
  await employee.getByRole('option', { name: 'Confirmation letter' }).click();
  await form.getByLabel('Subject').fill(subject);
  await form.getByLabel('Details').fill('Please confirm that I work here.');
  await form.getByRole('button', { name: 'Send request' }).click();
  const request = employee.getByRole('article').filter({ hasText: subject });
  await expect(request).toContainText('Waiting for HR');

  const hr = await openAs(browser, 'hr', '/hr-requests');
  await hr.getByRole('link', { name: subject }).click();
  await hr.getByRole('button', { name: 'Start review' }).click();
  await hr.getByLabel('Response', { exact: true }).fill('The letter is attached.');
  await hr.getByLabel('Response document').setInputFiles({
    name: 'letter.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n%%EOF\n'),
  });
  await hr.getByRole('button', { name: 'Complete request' }).click();
  await hr.getByRole('dialog').getByRole('button', { name: 'Complete request' }).click();
  await expect(hr.getByText('The letter is attached.')).toBeVisible();

  await employee.reload();
  const download = employee.waitForEvent('download');
  await request.getByRole('button', { name: 'Download letter.pdf' }).click();
  expect((await download).suggestedFilename()).toBe('letter.pdf');
});
