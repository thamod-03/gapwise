import { expect, test } from '@playwright/test';

test('modules and topics are still there after a reload', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Modules', exact: true }).click();
  await page
    .getByLabel('Module name')
    .fill('Object-oriented programming with a long name');
  await page.getByRole('radio', { name: '2' }).check();
  await page.getByRole('button', { name: 'Add module' }).click();
  await page.getByRole('link', { name: /Object-oriented/ }).click();
  await page.getByLabel('Add topics, one per line').fill('Classes\nInheritance');
  await page.getByRole('button', { name: 'Add topics' }).click();
  await page.getByRole('checkbox', { name: 'Classes' }).check();
  await expect(page.getByText('1 of 2 done')).toBeVisible();
  await page.reload();

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Object-oriented');
  await expect(page.getByRole('checkbox', { name: 'Classes' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Inheritance' })).not.toBeChecked();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('modules can be added offline', async ({ page, context, browserName }) => {
  test.skip(
    browserName !== 'chromium',
    'Playwright supports service workers in Chromium only',
  );
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('link', { name: 'Modules', exact: true }).click();
  await page.getByLabel('Module name').fill('Networks');
  await page.getByRole('button', { name: 'Add module' }).click();

  await expect(page.getByRole('link', { name: /Networks/ })).toBeVisible();
});
