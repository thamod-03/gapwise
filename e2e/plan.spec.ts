import { expect, test } from '@playwright/test';

test('a dated module gets a plan that keeps changed hours', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 31, 10));
  await page.goto('./#/modules');
  await page.getByLabel('Module name').fill('Networks');
  await page.getByRole('button', { name: 'Add module' }).click();
  await expect(page.getByRole('link', { name: /Networks/ })).toBeVisible();
  await page.getByRole('link', { name: 'Exams', exact: true }).click();
  await page.getByRole('button', { name: 'Add Networks date' }).click();
  await page.getByLabel('Date', { exact: true }).fill('2027-01-02');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saturday 2 January, in 2 days (tentative)')).toBeVisible();

  await page.getByRole('link', { name: 'Plan', exact: true }).click();
  await expect(page.getByText('Networks, 6 sessions')).toHaveCount(2);
  await page.getByLabel('Study time on Thursday 31 December').selectOption('2');
  await expect(page.getByText('Networks, 2 sessions')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Networks, 2 sessions')).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('ticked sessions stay ticked, and the list stays put', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 31, 10));
  await page.goto('./#/modules');
  await page.getByLabel('Module name').fill('Networks');
  await page.getByRole('button', { name: 'Add module' }).click();
  await page.getByRole('link', { name: /Networks/ }).click();
  await page.getByLabel('Add topics, one per line').fill('Routing\nSwitching');
  await page.getByRole('button', { name: 'Add topics' }).click();
  await expect(page.getByText('0 of 2 done')).toBeVisible();
  await page.getByRole('link', { name: 'Exams', exact: true }).click();
  await page.getByRole('button', { name: 'Add Networks date' }).click();
  await page.getByLabel('Date', { exact: true }).fill('2027-01-02');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saturday 2 January, in 2 days (tentative)')).toBeVisible();

  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await page.getByRole('checkbox', { name: /Routing/ }).check();
  await expect(page.getByText('1 of 6 done')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /Routing/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Switching/ })).not.toBeChecked();
  await expect(page.getByRole('checkbox')).toHaveCount(6);

  // The next day only the unfinished topic is left.
  await page.clock.setFixedTime(new Date(2027, 0, 1, 10));
  await page.reload();
  await expect(page.getByText('0 of 6 done')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /Switching/ })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /Routing/ })).toHaveCount(0);
});
