import { readFileSync } from 'node:fs';
import site from '../../site.json';
import { fits, linkTab, ready, visit, switchLanguage, test, expect } from './driver';
const { libraries, routes } = JSON.parse(
  readFileSync((process.env.NOTES_TEST_ROOT || '.') + '/.generated/library.json', 'utf8'),
);

for (const [locale, copy] of Object.entries(site.locales)) {
  const prefix = locale === 'en' ? '' : locale + '/';
  test(locale + ' · home, navigation and both palettes', async ({ page, baseURL }) => {
    await visit(page, prefix);
    await expect(page.locator('main h1')).toHaveText(copy.heading.join(''));
    await expect(page.locator('html')).toHaveAttribute('lang', copy.htmlLang);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#search')).toHaveAttribute('placeholder', copy.placeholder);
    const palettes = page.locator('.navbar__items--right > div:last-child button');
    await palettes.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.locator('.browse-heading a').click();
    await expect(page).toHaveURL(/\/topics\/$/);
    await expect(page.locator('.topic-card')).toHaveCount(libraries[locale].topics.length);
    await fits(page);
    for (const path of ['bookmarks/', 'history/', '404/']) {
      await visit(page, prefix + path);
      await expect(page.locator('html')).toHaveAttribute('lang', copy.htmlLang);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    }
    const missing = await page.goto('./' + prefix + 'not-a-real-route/');
    expect(missing?.status()).toBe(404);
    await ready(page);
    await expect(page.locator('main.missing')).toHaveAttribute('lang', copy.htmlLang);
    const home = new URL('./' + prefix, baseURL);
    await expect(page.locator('.navbar__brand').first()).toHaveAttribute('href', home.pathname);
    await expect(page.locator('.navbar__items .navbar__link').first()).toHaveAttribute(
      'href',
      home.pathname + 'topics/',
    );
    await page.keyboard.press('Control+k');
    await expect(page.locator('#global-search')).toHaveAttribute('placeholder', copy.placeholder);
    await expect(page.locator('dialog .results a').first()).toHaveAttribute(
      'href',
      home.pathname + 'topics/',
    );
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(home.href + 'not-a-real-route/');
    await expect(page.locator('.missing .primary')).toHaveAttribute(
      'href',
      new RegExp('/' + prefix + '#search$'),
    );
    await page.locator('.missing .primary').click();
    await expect(page.locator('#search')).toBeFocused();
  });
  test(locale + ' · keyboard search, dismissal and recovery', async ({ page }) => {
    await visit(page, prefix);
    await page.keyboard.press('/');
    await expect(page.locator('#search')).toBeFocused();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+k');
    const input = page.locator('#global-search');
    await expect(input).toBeFocused();
    await expect(page.locator('dialog .results a')).toHaveCount(3);
    await input.press('ArrowDown');
    await expect(page.locator('dialog [aria-selected=true]')).toHaveCount(1);
    if (!routes.length) {
      await input.fill('no-data');
      await expect(page.locator('dialog [role=status]')).toBeVisible();
      await expect(page.locator('dialog .result')).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog')).not.toBeVisible();
    await page.locator('.nav-search').click();
    await page.locator('dialog .results a').last().click();
    await expect(page).toHaveURL(/\/history\/$/);
  });
}

test('Escape closes home suggestions from their links and keeps the input ready', async ({
  page,
  browserName,
}) => {
  await visit(page);
  const input = page.locator('#search');
  await input.focus();
  await page.keyboard.press(linkTab(browserName));
  await expect(page.locator('.home-search [role=option]').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).toBeFocused();
  await input.press('ArrowDown');
  await expect(page.locator('.home-search [aria-selected=true]')).toHaveCount(1);
});

test('slash in an open drawer keeps search and dismissal above the page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page);
  const opener = page.locator('.navbar__toggle');
  const close = page.locator('.navbar-sidebar__close');
  await opener.click();
  await expect(close).toBeFocused();
  await page.keyboard.press('/');
  await expect(page.locator('#global-search')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('large text keeps the site name and search usable near the desktop breakpoint', async ({
  page,
}) => {
  await visit(page, 'topics/');
  await page.evaluate(async () => {
    document.documentElement.style.fontSize = '150%';
    await document.fonts.ready;
  });
  const search = page.locator('.nav-search');
  const title = page.locator('.navbar__items .navbar__title').first();
  for (const width of [320, 375, 997, 1081, 1440]) {
    await page.setViewportSize({ width, height: 760 });
    await expect(search).toHaveAccessibleName('Search');
    await expect(title).toBeVisible();
    expect(await title.evaluate((el) => el.scrollWidth - el.clientWidth), String(width)).toBe(0);
    expect(await title.evaluate((el) => el.scrollHeight - el.clientHeight), String(width)).toBe(0);
    if (width === 1440) await expect(search.locator('kbd')).toBeVisible();
    else await expect(search.locator('kbd')).toBeHidden();
    await search.click();
    await expect(page.locator('#global-search')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(search).toBeFocused();
    await fits(page);
  }
});

test('320px · all language controls remain usable and return to the same page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 690 });
  await visit(page, 'bookmarks/');
  await switchLanguage(page, 'zh-Hant-HK');
  await switchLanguage(page, 'zh-Hans');
  await switchLanguage(page, 'en');
  await expect(page).toHaveURL(/\/bookmarks\/$/);
  const opener = page.locator('.navbar__toggle');
  const drawer = page.locator('.navbar-sidebar');
  const close = drawer.locator('.navbar-sidebar__close');
  await opener.click();
  await expect(drawer).toBeInViewport();
  await expect(close).toBeFocused();
  const brand = drawer.locator('.navbar__brand');
  await brand.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(drawer.locator('.menu__list a').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(brand).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).not.toBeInViewport();
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  await expect(close).toBeFocused();
  await close.click();
  await expect(opener).toBeFocused();
});

test('static routes are readable without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    for (const path of ['', 'zh-Hant/', 'zh-Hans/']) {
      await page.goto('./' + path);
      await expect(page.locator('main h1')).toBeVisible();
      await page.locator('.browse-heading a').click();
      await expect(page.locator('main h1')).toBeVisible();
      await fits(page);
    }
  } finally {
    await page.close();
  }
});

test('an unreadable stored value remains intact', async ({ page }) => {
  const key = site.storage + '-v1';
  await page.addInitScript((key) => localStorage.setItem(key, '{bad'), key);
  await visit(page, 'bookmarks/');
  await expect(page.locator('[role=alert].warning')).toBeVisible();
  await page.reload();
  await ready(page);
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe('{bad');
});
