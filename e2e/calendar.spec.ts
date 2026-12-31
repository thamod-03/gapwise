import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('a calendar file is made from the plan', async ({ page }) => {
  // Test browsers have no share sheet, so phones use the download here too.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined });
  });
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
  await page.getByRole('link', { name: 'Get reminders in your calendar' }).click();
  await page.getByLabel('Start studying at').fill('18:30');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exams and study time' }).click();
  const download = await downloading;

  expect(download.suggestedFilename()).toBe('gapwise-exams-and-study.ics');
  const text = await readFile(await download.path(), 'utf8');
  expect(text).toContain('SUMMARY:Exam: Networks (tentative)');
  expect(text).toContain('DTSTART:20261231T183000');
  await page.reload();
  await expect(page.getByLabel('Start studying at')).toHaveValue('18:30');
});
