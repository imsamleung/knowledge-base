import { readFile } from 'node:fs/promises';
import site from '../../site.json';
import { visit, ready, fits, linkTab, switchLanguage, test, expect } from './driver';
const id = 'fields/values/table';
const article = 'docs/' + id + '/';
const key = site.storage + '-v1';

test('topic jumps identify the current group and keep the full list', async ({ page, isMobile }) => {
  await visit(page, 'topics/examples/');
  const menu = page.locator(isMobile ? '.jump-menu' : '.rail');
  if (isMobile) {
    const trigger = menu.locator('summary');
    const point = (await trigger.boundingBox())!;
    await trigger.click();
    const after = (await trigger.boundingBox())!;
    expect(Math.abs(after.y - point.y)).toBeLessThanOrEqual(1);
  }
  const anchor = menu.locator('a[href="#topic-examples/checks/http"]');
  await anchor.click();
  await expect(page).toHaveURL(/#topic-examples\/checks\/http$/);
  await expect(page.locator('.note-group li')).toHaveCount(4);
  await expect(anchor).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('.note-group[id="topic-examples"] h2')).toHaveCount(0);
  await expect(page.locator('[id="topic-examples/checks/http"]')).toBeInViewport();
});

test('search identifies matched text, saved results and the Enter target', async ({ page }) => {
  await page.addInitScript(
    ({ key, id }) =>
      localStorage.setItem(
        key,
        JSON.stringify({ version: 2, bookmarks: [id], history: ['fields/other'] }),
      ),
    { key, id },
  );
  await visit(page);
  await page.keyboard.press('Control+k');
  const input = page.locator('#global-search');
  const options = page.locator('dialog [role=option]');
  await expect(page.locator('dialog [role=group]')).toHaveCount(3);
  await input.fill('fix-42');
  await expect(options).toHaveCount(1);
  await expect(options.first().locator('mark').first()).toHaveText('FIX-42');
  await expect(options.first()).toHaveAccessibleName(/Bookmarked/);
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await input.dispatchEvent('compositionstart');
  await input.press('Enter');
  await expect(input).toBeFocused();
  await input.dispatchEvent('compositionend');
  await input.fill('sample');
  await expect(options.nth(1)).toBeVisible();
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  const href = await options.nth(1).getAttribute('href');
  await input.press('ArrowDown');
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveAttribute(
    'aria-activedescendant',
    (await options.nth(1).getAttribute('id'))!,
  );
  await input.press('Enter');
  await expect(page).toHaveURL(new URL(href!, page.url()).href);
});

test('unavailable entries are counted privately and still backed up', async ({ page }) => {
  const missing = 'retired/fictional-note';
  await page.addInitScript(
    ({ key, missing }) =>
      localStorage.setItem(
        key,
        JSON.stringify({ version: 2, bookmarks: [missing], history: [missing] }),
      ),
    { key, missing },
  );
  await visit(page, 'history/');
  await expect(page.locator('main')).toContainText('1 unavailable history entry');
  await expect(page.locator('main')).not.toContainText(missing);
  await expect(page.locator('main')).not.toContainText('No recent notes');
  await page.locator('main a[href*="/bookmarks/"]').click();
  await expect(page.locator('main')).toContainText('1 unavailable bookmark');
  await expect(page.locator('main')).not.toContainText(missing);
  await expect(page.locator('main')).not.toContainText('No bookmarks yet');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Back up', exact: true }).click();
  const backup = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'));
  expect(backup).toEqual({ version: 2, bookmarks: [missing], history: [missing] });
  const lists = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
  expect(lists.bookmarks).toEqual([missing]);
  expect(lists.history).toEqual([missing]);
});

test('history accepts relative days and local calendar dates in each language', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 1, 12));
  await page.addInitScript(
    ({ key, id }) => {
      const now = new Date();
      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 2,
          bookmarks: [],
          history: [id, 'fields/other'],
          visitedAt: { [id]: +now, 'fields/other': +yesterday },
        }),
      );
    },
    { key, id },
  );
  for (const prefix of ['', 'zh-Hant/', 'zh-Hans/']) {
    await visit(page, prefix + 'history/');
    const input = page.locator('.filter input');
    const hits = page.locator('[data-entry]');
    const when = '2026-12-31';
    await expect(page.locator('h2 time[datetime="' + when + '"]')).toBeVisible();
    await expect(hits).toHaveCount(2);
    await input.fill(prefix ? '昨天' : 'yesterday');
    await expect(hits).toHaveCount(1);
    await expect(hits).toHaveAttribute('data-entry', 'fields/other');
    await input.fill(prefix ? '今天' : 'today');
    await expect(hits).toHaveAttribute('data-entry', id);
    await input.fill(when);
    await expect(hits).toHaveAttribute('data-entry', 'fields/other');
    expect(new URL(page.url()).search).toBe('');
  }
});

for (const prefix of ['', 'zh-Hant/', 'zh-Hans/']) {
  test('Search a section and save once · ' + (prefix || 'en'), async ({ page }) => {
    await visit(page, prefix);
    await expect(page.locator('.topic-card')).toHaveCount(2);
    await page.locator('#search').fill('FIX-42');
    const hit = page.locator('.home-search .result');
    await expect(hit).toHaveCount(1);
    await expect(hit).toHaveAttribute('href', /\/fields\/values\/table\/#lookup$/);
    await page.locator('#search').press('ArrowDown');
    await page.locator('#search').press('Enter');
    await expect(page).toHaveURL(/#lookup$/);
    const bookmark = page.locator('.note-actions .bookmark');
    await bookmark.click();
    await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
    await switchLanguage(page, prefix ? 'en' : 'zh-Hant-HK');
    await expect(page).toHaveURL(/#lookup$/);
    await expect(page.locator('.note-actions .bookmark')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.note-body h1')).toBeVisible();
    await expect(page.locator('.copy-value')).toContainText('FIX-42');
    await expect(page.locator('.code-details')).toContainText('printf "fixed"');
    const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
    expect(saved.bookmarks).toEqual([id]);
    expect(saved.history).toEqual([id]);
    await fits(page);
  });
}

test('MDX search, section links and language changes share the rendered ID', async ({ page }) => {
  await visit(page);
  await page.locator('#search').fill('MDX-1234');
  const hit = page.locator('.home-search .result');
  await expect(hit).toHaveAttribute('href', /\/result\/#result$/);
  await expect(hit).not.toContainText('/*');
  await hit.click();
  for (const [lang, title] of [
    ['en', 'Lookup table'],
    ['zh-Hant-HK', '速查表'],
    ['zh-Hans', '速查表'],
  ]) {
    if (lang !== 'en') await switchLanguage(page, lang);
    await expect(page).toHaveURL(/\/result\/#result$/);
    await expect(page.locator('h2#result')).toHaveText(title);
    await expect(page.locator('h2#legacy')).toBeVisible();
  }
});

test('a section heading names the content and the two sidebars have distinct names', async ({
  page,
  isMobile,
}) => {
  for (const [locale, sidebar, outline, title, copy] of [
    ['', 'Topic navigation', 'On this page', 'Lookup table', 'Copy section link'],
    ['zh-Hant/', '主題目錄', '本頁目錄', '速查表', '複製章節連結'],
    ['zh-Hans/', '主题目录', '本页目录', '速查表', '复制章节链接'],
  ]) {
    await visit(page, locale + article);
    await expect(page.locator('h2#lookup')).toHaveAccessibleName(title);
    await expect(page.locator('#lookup .copy')).toHaveAccessibleName(copy);
    await expect(page.locator('#lookup .copy')).toHaveAccessibleDescription(title);
    if (isMobile) {
      await expect(page.locator('.inline-outline summary')).toHaveText(outline);
    } else {
      await expect(page.getByRole('complementary', { name: sidebar })).toBeVisible();
      await expect(page.getByRole('complementary', { name: outline })).toBeVisible();
    }
  }
});

test('phone suggestions leave the directory visible and accept the first tap outside', async ({
  page,
  isMobile,
}) => {
  for (const [width, height] of [
    [320, 650],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await visit(page, 'zh-Hant/');
    await page.locator('#search').fill('FIX-42');
    await expect(page.locator('.home-search .result')).toBeVisible();
    const panel = await page.locator('.home-search .suggestions').boundingBox();
    const link = page.locator('.topic-title').first();
    expect((await link.boundingBox())!.y).toBeGreaterThanOrEqual(panel!.y + panel!.height);
    const destination = await link.getAttribute('href');
    if (isMobile) await link.tap();
    else await link.click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(destination);
  }
});

test('search retries a truncated index without losing the question', async ({ page }) => {
  await page.route('**/search/en.json', (route) => route.fulfill({ json: [] }), { times: 1 });
  await visit(page);
  await page.locator('#search').fill('test-token');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('#search')).toHaveValue('test-token');
  await expect(page.locator('.result')).toHaveCount(1);
});

test('tabbing out of phone suggestions keeps the next link below the navbar', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await visit(page, article);
  await visit(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = '150%'));
  await page.locator('#search').focus();
  await page.locator('.home-search .results a').last().focus();
  await page.keyboard.press(linkTab(browserName));
  const link = page.locator('.recent a').first();
  await expect(link).toBeFocused();
  await expect(page.locator('.home-search .suggestions')).toHaveCount(0);
  const bar = (await page.locator('.navbar').boundingBox())!;
  await expect.poll(async () => (await link.boundingBox())!.y).toBeGreaterThanOrEqual(bar.height);
});

test('leaving the inline outline reveals the focused article action', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await visit(page, article);
  const outline = page.locator('.inline-outline');
  await outline.locator('summary').click();
  await outline.locator('a').last().focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('.note-actions .bookmark')).toBeFocused();
  await expect(outline).not.toHaveAttribute('open', '');
});

test('the zoom control never covers a diagram', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 650 });
  for (const [prefix, label] of [
    ['', 'Enlarge diagram'],
    ['zh-Hant/', '放大圖表'],
    ['zh-Hans/', '放大图表'],
  ]) {
    await visit(page, prefix + article);
    await page.addStyleTag({ content: 'html { font-size: 150% !important }' });
    const opener = page.getByRole('button', { name: label });
    await opener.scrollIntoViewIfNeeded();
    const image = opener.locator('img');
    await image.evaluate((img: HTMLImageElement) => img.decode());
    const bounds = await image.boundingBox();
    const icon = await opener.locator('svg').boundingBox();
    expect(icon!.y).toBeGreaterThanOrEqual(bounds!.y + bounds!.height - 1);
    await expect(opener).toContainText(label);
    await fits(page);
  }
});

test('copy exact references, open a diagram and return to the heading', async ({
  page,
  context,
  browserName,
}) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  else {
    // WebKit cannot grant clipboard permissions. Capture writes only in this test page.
    await page.addInitScript(() => {
      let copied = '';
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value: string) => {
            copied = value;
          },
          readText: async () => copied,
        },
      });
    });
  }
  await visit(page, article + '?via=test#lookup');
  await page.locator('.copy-value button').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('FIX-42');
  await page.locator('.note-actions .copy').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/table\/$/);
  await page.locator('#details .copy').focus();
  await page.locator('#details .copy').press('Enter');
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toMatch(/\/table\/#details$/);
  await page.locator('.code-details summary').click();
  await expect(page.locator('.code-tools > span')).toHaveText('bash');
  await page.locator('.code-tools .copy').click();
  await expect
    .poll(() => page.evaluate(async () => (await navigator.clipboard.readText()).trim()))
    .toBe('printf "fixed"');
  await page.locator('.diagram-open').click();
  const dialog = page.locator('.diagram-view');
  await expect(dialog).toBeVisible();
  const diagram = dialog.locator('.diagram-stage img');
  const original = await diagram.getAttribute('src');
  for (const lane of ['Read', 'Write']) {
    const button = dialog.getByRole('button', { name: lane, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(diagram).toHaveAttribute('src', /^blob:/);
    const dimmed = await diagram.evaluate(async (img: HTMLImageElement) => {
      const text = await (await fetch(img.src)).text();
      const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      return [...doc.querySelectorAll<SVGElement>('[data-lane]')]
        .filter((el) => el.style.opacity)
        .map((el) => el.dataset.lane);
    });
    expect(dimmed).toEqual([lane === 'Read' ? 'write' : 'read']);
    await expect
      .poll(() => diagram.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  await dialog.getByRole('button', { name: 'All paths' }).click();
  await expect(diagram).toHaveAttribute('src', original!);
  await page.keyboard.press('=');
  await expect(dialog).toContainText('125%');
  await expect(dialog.getByRole('button', { name: 'Reset zoom · 125%' })).toBeVisible();
  const stage = dialog.locator('.diagram-stage');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => stage.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  await page.keyboard.press('0');
  await expect(dialog).toContainText('100%');
  await expect.poll(() => stage.evaluate((node) => node.scrollLeft)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.diagram-open')).toBeFocused();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.locator('.to-top').click();
  await expect(page.locator('.note-body h1')).toBeFocused();
  await expect(page).toHaveURL(/#lookup$/);
});

test('plain inline code, wrapping and manual copying survive theme upgrades', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await visit(page, 'zh-Hant/docs/examples/checks/http/result/');
  await expect(page.locator('.markdown p code')).toHaveText('MDX-1234');
  await expect(page.locator('.copy-value')).toHaveCount(0);
  const code = page.locator('pre code');
  await page.getByRole('button', { name: '切換自動換行' }).click();
  await expect(code).toHaveCSS('white-space', 'pre-wrap');
  await fits(page);
  const dialog = page.waitForEvent('dialog');
  const clicking = page.getByRole('button', { name: '複製程式碼' }).click();
  const prompt = await dialog;
  await prompt.dismiss();
  await clicking;
  expect(prompt.message()).toBe('請複製以下文字');
  expect(prompt.defaultValue().trim()).toBe('printf "' + 'sample '.repeat(30) + 'end"');
});

test('unlisted and draft content stay out of public navigation', async ({ page }) => {
  await visit(page, 'zh-Hant/topics/fields/');
  await expect(page.locator('.note-group li')).toHaveCount(2);
  await expect(page.locator('.note-group .english')).toHaveCount(1);
  await page.locator('.note-group a[href*="/other/"]').click();
  await expect(page.locator('.fallback')).toBeVisible();
  await expect(page.locator('.note-body [lang="en"]')).toBeVisible();
  await page.locator('.connections a').first().click();
  await expect(page).toHaveURL(/\/zh-Hant\/docs\/fields\/values\/table\/$/);
  await page.locator('.note-body a[href*="/tags/inspect/"]').click();
  await expect(page.locator('.tag-entries li')).toHaveCount(2);
  await page.locator('.page-heading a').click();
  await expect(page).toHaveURL(/\/zh-Hant\/docs\/tags\/$/);
  await expect(page.locator('.tag-list a')).toHaveText('#inspect 2');
  await page.locator('.tag-list a').click();
  await expect(page.locator('.tag-entries li')).toHaveCount(2);
  await visit(page, 'docs/fields/secret/');
  await expect(page.locator('.note-actions .bookmark')).toHaveCount(0);
  const missing = await page.request.get('./docs/fields/unpublished/');
  expect(missing.status()).toBe(404);
});

test('the article drawer cycles through the active panel and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page, article);
  const drawer = page.locator('.navbar-sidebar');
  const trigger = page.locator('.navbar__toggle');
  await trigger.click();
  await expect(drawer.locator('.navbar-sidebar__close')).toBeFocused();
  await expect(drawer.locator('.topic-switch select')).toBeInViewport();
  await drawer.locator('.navbar__brand').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(drawer.locator('.theme-doc-sidebar-menu :focus')).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(drawer.locator('.navbar__brand')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('removal, undo and a second import never duplicate bookmarks', async ({ page }) => {
  await visit(page, article);
  await page.locator('.bookmark').click();
  await visit(page, 'bookmarks/');
  await expect(page.locator('.saved-card')).toHaveCount(1);
  await page.locator('.remove').click();
  await page.keyboard.press('Control+z');
  await expect(page.locator('.saved-card')).toHaveCount(1);
  const backup = { version: 2, bookmarks: [id, 'fields/other'], history: ['fields/other'] };
  const file = {
    name: 'test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  };
  const input = page.locator('input[type=file]');
  await input.setInputFiles(file);
  await expect(page.locator('.saved-card')).toHaveCount(2);
  await page.locator('.remove').first().click();
  await expect(page.locator('.undo')).toBeVisible();
  await input.setInputFiles(file);
  await expect(page.locator('.saved-card')).toHaveCount(2);
  await expect(page.locator('.undo')).toHaveCount(0, { timeout: 1500 });
  await input.setInputFiles(file);
  await expect(page.locator('.saved-card')).toHaveCount(2);
  await visit(page, 'history/');
  await expect(page.locator('[data-entry]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Clear history' }).click();
  await expect(page.locator('[data-entry]')).toHaveCount(0);
  await page.locator('.undo button').click();
  await expect(page.locator('[data-entry]')).toHaveCount(2);
});

test('saving a bookmark again dismisses its pending removal', async ({ page }) => {
  await visit(page, article);
  const bookmark = page.locator('.note-actions .bookmark');
  await bookmark.click();
  await bookmark.click();
  await expect(page.locator('.undo')).toBeVisible();
  await bookmark.click();
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.toast')).toHaveText(['Bookmarked'], { timeout: 1200 });
  const other = await page.context().newPage();
  await visit(other, 'zh-Hant/' + article);
  await bookmark.click();
  await expect(page.locator('.undo')).toBeVisible();
  const translated = other.locator('.note-actions .bookmark');
  await expect(translated).toHaveAttribute('aria-pressed', 'false');
  await translated.click();
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.undo')).toHaveCount(0, { timeout: 1500 });
  await other.close();
});

test('large text leaves the undo action on screen and focus pauses its timer', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.clock.install();
  await visit(page, article);
  await page.evaluate(() => (document.documentElement.style.fontSize = '150%'));
  const bookmark = page.locator('.note-actions .bookmark');
  await bookmark.click();
  await bookmark.click();
  const undo = page.locator('.undo button');
  await undo.focus();
  await page.clock.fastForward(6000);
  await expect(undo).toBeFocused();
  await expect(page.locator('.toast')).toHaveCount(1);
  await expect(page.locator('.undo')).toBeInViewport({ ratio: 1 });
  await undo.press('Enter');
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await expect(bookmark).toBeFocused();
});

test('static references lead with answers while procedures keep their prerequisites', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    for (const [prefix, background, related] of [
      ['', 'Background', 'Related notes'],
      ['zh-Hant/', '背景概念', '延伸閱讀'],
      ['zh-Hans/', '背景概念', '延伸阅读'],
    ]) {
      await page.goto('./' + prefix + article);
      const headings = page.locator('article h2');
      await expect(headings.first()).toHaveAttribute('id', 'lookup');
      await expect(page.locator('.connections h2').first()).toHaveText(background);
      await expect(page.locator('.connections h2').nth(1)).toHaveText(related);
      await expect(page.locator('.connections a[href*="/fields/other/"]')).toHaveCount(1);
      await expect(headings.nth(2)).toHaveAttribute('id', 'end');
      await expect(headings.nth(3)).toHaveText(background);
      await page.goto('./' + prefix + 'docs/examples/archive/events/incoming/');
      await expect(headings.first()).toHaveText(background);
      await expect(headings.nth(1)).toHaveAttribute('id', 'check');
    }
  } finally {
    await page.close();
  }
});

test('walkthrough changes scenarios and its first result survives without JavaScript', async ({
  page,
  browser,
  baseURL,
}) => {
  await visit(page, 'docs/examples/run/');
  await expect(page.locator('.walkthrough')).toContainText('first result');
  await page.locator('.walkthrough select').selectOption('1');
  await expect(page.locator('.walkthrough')).toContainText('second result');
  await page.locator('.note-actions a').click();
  await expect(page).toHaveURL(/#experiment$/);
  const staticPage = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await staticPage.goto('./docs/examples/run/');
    await expect(staticPage.locator('.walkthrough')).toContainText('first result');
    await staticPage.goto('./topics/fields/');
    await staticPage.locator('.note-group a[href*="/table/"]').click();
    await expect(staticPage.locator('#lookup')).toBeVisible();
  } finally {
    await staticPage.close();
  }
});

test('phone-sized reader preserves its measure with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await visit(page, 'zh-Hant/' + article);
  await expect(page.locator('.inline-outline')).toBeVisible();
  await expect(page.locator('.article-outline')).not.toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '150%';
  });
  await fits(page);
  await page.locator('.inline-outline summary').click();
  await page.locator('.inline-outline a[href="#details"]').click();
  await expect(page).toHaveURL(/#details$/);
  await expect(page.locator('.inline-outline')).not.toHaveAttribute('open', '');
  await page.reload();
  await ready(page);
  await expect
    .poll(async () =>
      page.locator('#details').evaluate((e) => Math.round(e.getBoundingClientRect().top)),
    )
    .toBeGreaterThan(61);
});

test('breadcrumbs link each real section and skip empty ancestors', async ({ page }) => {
  await visit(page, 'zh-Hant/docs/examples/checks/http/result/');
  const trail = page.locator('.trail nav');
  await expect(trail.locator('a')).toHaveText(['主題', '例子', '檢查', 'HTTP 回應']);
  await expect(trail.getByText('HTTP 回應')).toHaveAttribute('href', /#topic-examples\/checks\/http$/);
  await trail.getByText('檢查').click();
  await expect(page).toHaveURL(/\/topics\/examples\/#topic-examples\/checks$/);
  await expect(page.locator('[id="topic-examples/checks"]')).toBeInViewport();
  await visit(page, 'docs/examples/archive/events/incoming/');
  await expect(trail).toContainText('Archive');
  await expect(trail.locator('a')).toHaveText(['Topics', 'Examples', 'Events']);
});

test('nested category labels are translated while the shared URL stays stable', async ({ page }) => {
  for (const [prefix, query, label, count] of [
    ['', 'HTTP', 'Checks / HTTP', '1 topic · 1 note'],
    ['zh-Hant/', 'HTTP', '檢查 / HTTP 回應', '1 個主題 · 1 篇筆記'],
    ['zh-Hans/', 'HTTP', '检查 / HTTP 响应', '1 个主题 · 1 篇笔记'],
  ]) {
    await visit(page, prefix + 'topics/?q=' + query + '#references');
    await expect(page.locator('.filter .count')).toHaveText(count);
    await page.locator('.topic-sections a').click();
    await expect(page).toHaveURL(/\?category=checks%2Fhttp#references$/);
    const chip = page.locator('.filters button:not([aria-pressed])');
    await expect(chip).toContainText(label);
    await expect(page.locator('.note-group li')).toHaveCount(1);
    await chip.click();
    await expect(page.locator('.note-group li')).toHaveCount(2);
    await expect(page.locator('.filters button[aria-pressed]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.filters button[aria-pressed]').click();
    await expect(page.locator('.note-group li')).toHaveCount(4);
    await expect(page).toHaveURL(/\/topics\/examples\/$/);
    await fits(page);
  }
});

test('category-only links display the known parent name even without a direct group', async ({
  page,
}) => {
  await visit(page, 'topics/examples/?category=archive');
  await expect(page.locator('.filters button')).toHaveText('Archive ×');
  await expect(page.locator('.note-group li')).toHaveCount(1);
  await visit(page, 'topics/examples/?category=unknown');
  await expect(page.locator('.filters button')).toHaveText('Unknown category ×');
  await page.locator('.empty-state button').click();
  await expect(page.locator('.note-group li')).toHaveCount(4);
  await expect(page.locator('main h1')).toBeFocused();
});

test('resetting shared filters keeps the quick reference scope', async ({ page }) => {
  await visit(page, 'topics/fields/?q=missing&category=values#references');
  await expect(page.locator('.filter input')).toHaveValue('missing');
  await expect(page.locator('.note-group li')).toHaveCount(0);
  await page.locator('.empty-state button').click();
  await expect(page.locator('.note-group li')).toHaveCount(2);
  await expect(page).toHaveURL(/\/topics\/fields\/#references$/);
  await expect(page.locator('.filters button[aria-pressed]')).toHaveAttribute('aria-pressed', 'true');
});

test('shared filters survive reload without a hydration error', async ({ page, isMobile }) => {
  await visit(page, 'zh-Hant/topics/?q=欄位#references');
  await expect(page.locator('.topic-card')).toHaveCount(1);
  await expect(page.locator('.filter input')).toHaveValue('欄位');
  const section = page.locator('.topic-sections a');
  if (isMobile) await section.tap();
  else await section.click();
  await expect(page).toHaveURL(/\?category=values#references$/);
  await expect(page.locator('.note-group li')).toHaveCount(1);
  // Finish the old page's speculative requests before deliberately unloading
  // it. WebKit can report a cancelled preload as an uncaught ChunkLoadError.
  await page.waitForLoadState('networkidle');
  await page.reload();
  await ready(page);
  await expect(page.locator('.note-group li')).toHaveCount(1);
});

test('All topics and browser back restore the filters from the current URL', async ({ page }) => {
  await visit(page, 'topics/?q=absent#references');
  await expect(page.locator('.topic-card')).toHaveCount(0);
  await page.locator('.page-heading a').click();
  await expect(page).toHaveURL(/\/topics\/$/);
  await expect(page.locator('.topic-card')).toHaveCount(2);
  await page.goBack();
  await expect(page.locator('.filter input')).toHaveValue('absent');
  await expect(page.locator('.topic-card')).toHaveCount(0);
});

test('a public filter survives immediate navigation, back and reload', async ({ page }) => {
  await visit(page, 'topics/fields/?q=old');
  const input = page.locator('.filter input');
  await input.fill('test-token');
  await page.locator('.note-group li a').click();
  await expect(page.locator('article')).toBeVisible();
  await page.goBack();
  await expect(input).toHaveValue('test-token');
  await expect(page).toHaveURL(/\?q=test-token$/);
  await page.reload();
  await ready(page);
  await expect(input).toHaveValue('test-token');
  await expect(page.locator('.note-group li')).toHaveCount(1);
});

test('Escape during input method composition leaves the filter intact', async ({ page }) => {
  await visit(page, 'zh-Hant/topics/?q=HTTP');
  const input = page.locator('.filter input');
  await input.focus();
  await input.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
  await expect(input).toHaveValue('HTTP');
  await input.press('Escape');
  await expect(page).toHaveURL(/\/topics\/$/);
});
