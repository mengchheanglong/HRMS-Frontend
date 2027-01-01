import { expect, test } from '@playwright/test';

test('Employee demo keeps requests local and resets on exit', async ({ page }) => {
  await page.route('**/api/v1/auth/refresh', (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto('/login');
  const open = page.getByRole('button', { name: 'Try employee demo' });
  await expect(open).toBeVisible();
  const calls: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/')) calls.push(request.url());
  });
  await open.click();
  await expect(page.getByText('14 days')).toBeVisible();
  await expect(page.getByText('2 open')).toBeVisible();
  const requests = page.getByRole('link', { name: 'Open my requests' });
  await requests.click();
  await page.getByRole('button', { name: 'New request' }).click();
  await page.getByRole('combobox', { name: /Category/ }).click();
  await page.getByRole('option').first().click();
  await page.getByLabel('Subject').fill('Sample campus letter');
  await page.getByLabel('Details').fill('Please confirm my current position.');
  await page.getByRole('button', { name: 'Send request' }).click();
  const sample = page.getByRole('heading', { name: 'Sample campus letter' });
  await expect(sample).toBeVisible();
  await page.getByRole('button', { name: 'Exit demo' }).click();
  await open.click();
  await expect(page.getByText('2 open')).toBeVisible();
  await requests.click();
  await expect(page.getByRole('heading', { name: 'Letter for a visit' })).toBeVisible();
  await expect(sample).toHaveCount(0);
  expect(calls).toEqual([]);
});

test('Staff can inspect a request and find permitted pages with the keyboard', async ({ page }) => {
  await page.route('**/api/v1/auth/refresh', (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto('/login');
  await page.getByRole('button', { name: 'Try employee demo' }).click();
  const request = page.locator('summary').filter({ hasText: 'Letter for a visit' });
  await request.press('Enter');
  await expect(page.getByText('Waiting for HR')).toBeVisible();
  await request.press('Enter');
  await expect(page.getByText('Waiting for HR')).toBeHidden();
  const finder = page.getByRole('button', { name: 'Search workspace' });
  await finder.click();
  const input = page.getByRole('combobox', { name: 'Find a page' });
  await expect(input).toBeFocused();
  await input.fill('User accounts');
  await expect(page.getByText('No matching pages. Try another name.')).toBeVisible();
  await input.press('Escape');
  await expect(finder).toBeFocused();
  await page.keyboard.press('Control+k');
  await input.fill('leave');
  await expect(page.getByRole('option')).toHaveCount(2);
  await input.press('ArrowDown');
  await expect(page.getByRole('option', { selected: true })).toContainText('Leave approvals');
  await input.press('ArrowUp');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/me\/leave$/);
});
