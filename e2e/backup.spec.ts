import { expect, test } from '@playwright/test';

test('a backup brings back deleted data', async ({ page }) => {
  // Test browsers have no share sheet, so phones use the download here too.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined });
  });
  page.on('dialog', (dialog) => void dialog.accept());
  await page.goto('./#/modules');
  await page.getByLabel('Module name').fill('Networks');
  await page.getByRole('button', { name: 'Add module' }).click();
  await expect(page.getByRole('link', { name: /Networks/ })).toBeVisible();

  await page.getByRole('link', { name: 'Today', exact: true }).click();
  await page.getByRole('link', { name: 'Back up or restore' }).click();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Make a backup' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^gapwise-backup-\d{4}-\d\d-\d\d\.json$/);
  const file = await download.path();

  await page.getByRole('link', { name: 'Modules', exact: true }).click();
  await page.getByRole('link', { name: /Networks/ }).click();
  await page.getByRole('button', { name: 'Delete module' }).click();
  await expect(page.getByRole('heading', { name: 'Modules' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Networks/ })).toHaveCount(0);

  await page.goto('./#/backup');
  await page.getByLabel('Backup file').setInputFiles(file);
  await expect(page.getByText('Restored 1 module and 0 topics.')).toBeVisible();
  await page.getByRole('link', { name: 'Modules', exact: true }).click();
  await expect(page.getByRole('link', { name: /Networks/ })).toBeVisible();
});
