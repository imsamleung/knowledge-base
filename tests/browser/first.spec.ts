import { test, expect } from '@playwright/test';
import { visit } from './driver';

test('the first note unlocks a single topic and stays readable in each edition', async ({ page }) => {
  for (const prefix of ['', 'zh-Hant/', 'zh-Hans/']) {
    await visit(page, prefix);
    await expect(page.locator('.topic-card')).toHaveCount(1);
    await page.locator('.topic-title').click();
    await expect(page.locator('.note-group a')).toHaveCount(1);
    await expect(page.locator('.filter')).toHaveCount(0);
    await page.locator('.note-group a').click();
    await expect(page.locator('.note-body h1')).toHaveText('One entry');
    await expect(page.locator('.fallback')).toHaveCount(prefix ? 1 : 0);
    await expect(page.locator('.note-body .inline-outline')).toHaveCount(0);
    await expect(page.locator('.only-heading')).toHaveAttribute('href', '#label');
    if (prefix) await expect(page.locator('.note-body [lang=en]')).toBeVisible();
  }
});
