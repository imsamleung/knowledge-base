import { visit, test, expect } from './driver';

test('home opens the only quick reference directory without a topic chooser', async ({ page }) => {
  for (const prefix of ['', 'zh-Hant/', 'zh-Hans/']) {
    await visit(page, prefix);
    await page.locator('.home-links h2 a').click();
    await expect(page).toHaveURL(new RegExp('/' + prefix + 'topics/first/#references$'));
    await expect(page.locator('.note-group a')).toContainText('One entry');
    await expect(page.locator('.filters button[aria-pressed]')).toHaveAttribute('aria-pressed', 'true');
  }
});

test('the first note unlocks a single topic and stays readable in each edition', async ({ page }) => {
  for (const prefix of ['', 'zh-Hant/', 'zh-Hans/']) {
    await visit(page, prefix);
    await expect(page.locator('.topic-card')).toHaveCount(1);
    await page.locator('.topic-title').click();
    await expect(page.locator('.note-group a')).toHaveCount(1);
    await expect(page.locator('.filter')).toHaveCount(0);
    await expect(page.locator('.note-group h2')).toHaveCount(0);
    await expect(page.locator('.filters button')).toHaveCount(0);
    await page.locator('.note-group a').click();
    await expect(page.locator('.note-body h1')).toHaveText('One entry');
    await expect(page.locator('.fallback')).toHaveCount(prefix ? 1 : 0);
    await expect(page.locator('.note-body .inline-outline')).toHaveCount(0);
    await expect(page.locator('.only-heading')).toHaveAttribute('href', '#label');
    if (prefix) await expect(page.locator('.note-body [lang=en]')).toBeVisible();
  }
});

test('a shared quick filter can still be turned off on a single note', async ({ page }) => {
  await visit(page, 'topics/first/#references');
  await page.getByRole('button', { name: 'Quick reference', pressed: true }).click();
  await expect(page).toHaveURL(/\/topics\/first\/$/);
  await expect(page.locator('main h1')).toBeFocused();
  await expect(page.locator('.filters button')).toHaveCount(0);
  await expect(page.locator('#topic-first a')).toBeVisible();
});
