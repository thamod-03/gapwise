import { expect, test } from '@playwright/test';

test('an exam date is saved and shown on Today', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 31, 10));
  await page.goto('./#/modules');
  await page.getByLabel('Module name').fill('Networks');
  await page.getByRole('button', { name: 'Add module' }).click();
  await expect(page.getByRole('link', { name: /Networks/ })).toBeVisible();

  await page.getByRole('link', { name: 'Exams', exact: true }).click();
  await page.getByRole('button', { name: 'Add Networks date' }).click();
  await page.getByLabel('Date', { exact: true }).fill('2027-01-05');
  await page.getByLabel('Time, if known').fill('09:00');

  // The two fields must sit side by side without touching, which iPhones can break.
  const date = await page.getByLabel('Date', { exact: true }).boundingBox();
  const time = await page.getByLabel('Time, if known').boundingBox();
  expect(date!.x + date!.width).toBeLessThan(time!.x);

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Tuesday 5 January at 09:00, in 5 days')).toBeVisible();
  await page.reload();
  await page.getByRole('link', { name: 'Today', exact: true }).click();

  const hero = page.getByRole('link', { name: /Next exam/ });
  await expect(hero).toContainText('in 5 days');
  await expect(hero).toContainText('Tuesday 5 January at 09:00');
  await expect(page.getByRole('listitem').filter({ hasText: 'Exam' })).toHaveCount(1);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
