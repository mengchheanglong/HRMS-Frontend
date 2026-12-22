import { Browser, expect, Page, test } from '@playwright/test';

const PASSWORD = process.env['DEMO_PASSWORD'] ?? '';

async function openAs(browser: Browser, username: string, path: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(path);
  await page.getByLabel('Username or email').fill(username);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  return page;
}

test.beforeAll(() => {
  expect(PASSWORD, 'Set DEMO_PASSWORD to the value the backend uses').not.toBe('');
});

test('SELF-05 a document request goes from submit to download', async ({ browser }) => {
  // The name makes this run's request easy to find.
  const name = `Letter ${Date.now()}`;

  const employee = await openAs(browser, 'employee', '/me/documents');
  await employee.getByRole('button', { name: 'Request a document' }).click();
  const form = employee.getByRole('dialog');
  await form.getByRole('combobox', { name: 'Document' }).click();
  await employee.getByRole('option', { name: 'Other' }).click();
  await form.getByLabel('Which document?').fill(name);
  await form.getByLabel('Reason').fill('For a bank application.');
  await form.getByRole('button', { name: 'Send request' }).click();
  const request = employee.getByRole('article').filter({ hasText: name });
  await expect(request).toContainText('Waiting for HR to decide');

  const hr = await openAs(browser, 'hr', '/document-requests');
  await hr.getByRole('link', { name }).click();
  await hr.getByRole('button', { name: 'Approve request' }).click();
  await hr.getByRole('dialog').getByRole('button', { name: 'Approve request' }).click();
  await hr.getByLabel('Finished document').setInputFiles({
    name: 'letter.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n%%EOF\n'),
  });
  await hr.getByRole('button', { name: 'Upload and finish' }).click();
  await hr.getByRole('dialog').getByRole('button', { name: 'Upload document' }).click();
  await expect(hr.getByText('Ready to download')).toBeVisible();

  await employee.reload();
  const download = employee.waitForEvent('download');
  await request.getByRole('button', { name: 'Download letter.pdf' }).click();
  expect((await download).suggestedFilename()).toBe('letter.pdf');
});
