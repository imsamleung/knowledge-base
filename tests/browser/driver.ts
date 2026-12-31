import { test as base, expect, type Page } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && /onRecoverableError|hydrat/i.test(message.text()))
        errors.push(message.text());
    });
    await use(page);
    expect(errors, 'Uncaught exceptions and React hydration errors').toEqual([]);
  },
});
export { expect };

// On macOS WebKit, Option+Tab includes links in sequential keyboard navigation.
export function linkTab(browserName: string, reverse = false) {
  const modifier = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : '';
  return modifier + (reverse ? 'Shift+Tab' : 'Tab');
}

export async function visit(page: Page, route = '') {
  const response = await page.goto('./' + route);
  expect(response?.ok(), route).toBe(true);
  await ready(page);
}
export async function ready(page: Page) {
  await page.locator('html[data-has-hydrated=true]').waitFor({ state: 'attached' });
  await expect(page.locator('main h1')).toBeVisible();
  await fits(page);
}
export async function fits(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(1);
}
export async function switchLanguage(page: Page, lang: string) {
  await page.locator('.language-switch summary').click();
  await page.locator('.language-switch a[lang="' + lang + '"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await ready(page);
}
