import { fits, linkTab, visit, test, expect } from './driver';
import site from '../../site.json';
const ids = Array.from(
  { length: 60 },
  (_, i) => 'service-01/calls/item-' + String(i + 1).padStart(2, '0'),
).map((id, i) => (i < 48 ? id : id.replace('/calls/', '/route-' + (i - 47) + '/')));
const key = site.storage + '-v1';
const other = 'service-02/calls/item-01';

test('category selection narrows a directory and survives a return to the list', async ({ page }) => {
  await visit(page, 'topics/service-01/');
  const picker = page.getByRole('combobox', { name: 'Filter by category' });
  await expect(picker).toBeVisible();
  expect((await picker.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await picker.selectOption('route-4');
  const links = page.locator('.note-group a');
  await expect(links).toHaveCount(1);
  await links.first().click();
  await expect(page).toHaveURL(/\/route-4\/item-52\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\?category=route-4$/);
  await expect(picker).toHaveValue('route-4');
  await expect(links.first()).toBeFocused();
  await picker.selectOption('');
  await expect(links).toHaveCount(60);
  await expect(page).toHaveURL(/\/topics\/service-01\/$/);
});

test('directory columns follow the space available for long titles', async ({ page, isMobile }) => {
  await visit(page, 'topics/service-01/');
  const items = page.locator('.note-group li');
  const first = (await items.first().boundingBox())!;
  const second = (await items.nth(1).boundingBox())!;
  if (isMobile) {
    expect(second.x).toBe(first.x);
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1);
  } else {
    expect(second.x).toBeGreaterThan(first.x);
    expect(second.y).toBe(first.y);
  }
  await page.locator('html').evaluate((el) => (el.style.fontSize = '200%'));
  await fits(page);
  expect((await items.nth(1).boundingBox())!.x).toBe((await items.first().boundingBox())!.x);
});

test('multiple quick reference topics keep the chooser and both page titles visible', async ({
  page,
}) => {
  await visit(page);
  await page.locator('.home-links h2 a').click();
  await expect(page).toHaveURL(/\/topics\/#references$/);
  await expect(page.locator('.topic-card')).toHaveCount(20);
  const titleOffset = () =>
    page.evaluate(
      () =>
        document.querySelector('main h1')!.getBoundingClientRect().top -
        document.querySelector('.navbar')!.getBoundingClientRect().bottom,
    );
  expect(await titleOffset()).toBeGreaterThanOrEqual(0);
  await page.locator('.topic-title').first().click();
  await expect(page).toHaveURL(/\/topics\/service-01\/#references$/);
  await expect(page.locator('.note-group li')).toHaveCount(60);
  expect(await titleOffset()).toBeGreaterThanOrEqual(0);
});

test('home remains short and every topic is reachable from the directory', async ({
  page,
  isMobile,
}) => {
  await visit(page);
  await expect(page.locator('.topic-card:visible')).toHaveCount(isMobile ? 4 : 6);
  await page.locator('.browse-heading a').click();
  await expect(page.locator('.topic-card')).toHaveCount(20);
  await expect(page.locator('.filter .count')).toHaveText('20 topics · 364 notes');
  await page.locator('.filter input').fill('Service 19');
  await expect(page.locator('.topic-card')).toHaveCount(1);
  await expect(page.locator('.filter .count')).toHaveText('1 topic · 16 notes');
  await expect(page).toHaveURL(/q=Service\+19/);
  await page.locator('.topic-title').click();
  await expect(page.locator('.note-group li')).toHaveCount(16);
  await page.goBack();
  await expect(page.locator('.filter input')).toHaveValue('Service 19');
  await expect(page.locator('.topic-title')).toBeFocused();
  await fits(page);
});

test('long sidebars reveal the current entry and expand without losing siblings', async ({
  page,
  isMobile,
}) => {
  await visit(page, 'docs/' + ids[35] + '/#status');
  if (isMobile) await page.locator('.navbar__toggle').click();
  const scope = page.locator(isMobile ? '.navbar-sidebar' : '.theme-doc-sidebar-container');
  await expect(scope.locator('.theme-doc-sidebar-menu a[aria-current=page]')).toContainText('Entry 36');
  const filter = scope.locator('.filter-branch input').first();
  await expect(filter).toBeVisible();
  await filter.fill('Entry 42');
  await expect(scope.getByRole('link', { name: /Entry 42 / })).toBeVisible();
  await filter.fill('');
  await scope.locator('.filter-branch button').first().click();
  await expect(scope.getByRole('link', { name: /Entry 48 / })).toBeVisible();
  await fits(page);
});

test('a directory jump keeps the list, filtering narrows it and reset restores all', async ({
  page,
}) => {
  await visit(page, 'topics/service-01/');
  await expect(page.locator('.note-group li')).toHaveCount(60);
  const trigger = page.locator('.jump-menu summary');
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const initial = (await trigger.boundingBox())!;
  await trigger.click();
  const opened = (await trigger.boundingBox())!;
  expect(Math.abs(opened.x - initial.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(opened.y - initial.y)).toBeLessThanOrEqual(1);
  await page.locator('.jump-menu nav a').first().focus();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.locator('.jump-menu nav')).not.toBeVisible();
  await trigger.press('Enter');
  await page.locator('.jump-menu nav a').last().click();
  await expect(page).toHaveURL(/#topic-service-01\/route-\d+$/);
  await expect(page.locator('.note-group li')).toHaveCount(60);
  await page.locator('.filter input').fill('alias-1-52');
  await expect(page.locator('.note-group li')).toHaveCount(1);
  await expect(page.locator('.note-group p')).toContainText('alias-1-52');
  await expect(page.locator('.note-group p mark')).toHaveText('alias-1-52');
  await page.locator('.filter input').fill('absent-term');
  await page.locator('.empty-state button').click();
  await expect(page.locator('.note-group li')).toHaveCount(60);
  await fits(page);
});

test('a tag match explains the result in the directory and in global search', async ({ page }) => {
  await visit(page, 'topics/service-01/');
  await page.locator('.filter input').fill('group-10');
  const rows = page.locator('.note-group li');
  await expect(rows.first()).toBeVisible();
  await expect(rows.first().locator('mark')).toHaveText('group-10');
  await page.keyboard.press('Control+k');
  const field = page.locator('#global-search');
  await field.fill('group-10');
  const top = page.locator('dialog [role=option]').first();
  await expect(top.locator('mark')).toHaveText('group-10');
  await field.fill('alias-1-52');
  await expect(top.locator('mark')).toHaveText('alias-1-52');
  await expect(top).toHaveAttribute('href', /route-4\/item-52\/$/);
});

test('reverse tabbing exposes each note below the sticky category heading', async ({
  page,
  browserName,
}) => {
  await visit(page, 'topics/service-01/');
  const links = page.locator('.note-group li a');
  const previous = links.nth(20);
  await links.nth(21).focus();
  await previous.evaluate((node) =>
    window.scrollBy({ top: node.getBoundingClientRect().top + 5, behavior: 'instant' }),
  );
  await page.keyboard.press(linkTab(browserName, true));
  await expect(previous).toBeFocused();
  const heading = page.locator('.note-group h2').first();
  await expect
    .poll(async () => {
      const bar = (await heading.boundingBox())!;
      return (await previous.boundingBox())!.y - bar.y - bar.height;
    })
    .toBeGreaterThanOrEqual(0);
});

test('bookmark batches, sort, long-tail tags and query remain private', async ({ page, isMobile }) => {
  await page.addInitScript(
    ({ key, ids, other }) =>
      localStorage.setItem(key, JSON.stringify({ version: 2, bookmarks: [...ids, other], history: [] })),
    { key, ids, other },
  );
  await visit(page, 'bookmarks/');
  await expect(page.locator('.saved-card')).toHaveCount(24);
  await page.locator('.load-more').click();
  await expect(page.locator('.saved-card')).toHaveCount(48);
  await page.locator('.saved-card h2 a').nth(29).click();
  await expect(page.locator('main h1')).toContainText('Entry 30');
  await page.goBack();
  await expect(page.locator('.saved-card')).toHaveCount(48);
  await expect(page.locator('.saved-card h2 a').nth(29)).toBeFocused();
  await page.locator('select[aria-label="Topics"]').selectOption('service-01');
  const visibleTags = page.locator('main > .filters.tags [aria-pressed]:visible');
  await expect(visibleTags).toHaveCount(isMobile ? 2 : 6);
  await page.getByRole('button', { name: 'All tags' }).click();
  await page.locator('main > .filters.tags button').filter({ hasText: 'group-10 ' }).first().click();
  await page.getByRole('button', { name: 'Show fewer' }).click();
  await expect(visibleTags.first()).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.filter input').fill('alias-1-34');
  await expect(page.locator('.saved-card')).toHaveCount(1);
  await expect(page.locator('.saved-card')).toContainText('Entry 34');
  expect(new URL(page.url()).search).toBe('');
  await page.locator('select[aria-label="Sort"]').selectOption('title');
  await page.locator('select[aria-label="Topics"]').selectOption('service-02');
  await expect(page.locator('main > .filters.tags [aria-pressed=true]')).toHaveCount(0);
  await expect(page.locator('.filter input')).toHaveValue('alias-1-34');
  await fits(page);
});

test('undo restores a full history without dropping a newer visit from another tab', async ({
  page,
  context,
}) => {
  await page.addInitScript(
    ({ key, ids }) =>
      localStorage.setItem(key, JSON.stringify({ version: 2, bookmarks: [], history: ids })),
    { key, ids },
  );
  await visit(page, 'history/');
  await expect(page.locator('[data-entry]')).toHaveCount(50);
  const field = page.locator('.filter input');
  await field.fill('alias-1-46');
  await expect(page.locator('[data-entry]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Clear history' })).toHaveCount(0);
  expect(new URL(page.url()).search).toBe('');
  await field.fill('');
  await page.getByRole('button', { name: 'Clear history' }).click();
  await expect(page.locator('[data-entry]')).toHaveCount(0);
  const undo = page.locator('.undo button');
  await undo.focus();
  const second = await context.newPage();
  try {
    await visit(second, 'docs/' + ids[50] + '/');
    await expect(page.locator('[data-entry]')).toHaveAttribute('data-entry', ids[50]);
  } finally {
    await second.close();
  }
  await undo.click();
  await expect(page.locator('[data-entry]')).toHaveCount(50);
  await expect(page.locator('[data-entry]').first()).toHaveAttribute('data-entry', ids[50]);
  await expect(page.locator('[data-entry]').last()).toHaveAttribute('data-entry', ids[48]);
  await fits(page);
});

test('all source rows remain reachable through topic scope and section search', async ({ page }) => {
  await visit(page);
  await page.locator('#search').fill('TEST-17-8');
  await page.locator('.suggestions select').selectOption('service-17');
  const hit = page.locator('.result');
  await expect(hit).toHaveCount(1);
  await expect(hit).toHaveAttribute('href', /service-17\/calls\/item-08\/#status$/);
  await hit.click();
  await expect(page.locator('main h1')).toContainText('Entry 8');
  await expect(page).toHaveURL(/#status$/);
  await fits(page);
});

test('a pending filter keeps the pressed bookmark in place until release', async ({ page }) => {
  await page.addInitScript(
    ({ key, ids }) =>
      localStorage.setItem(key, JSON.stringify({ version: 2, bookmarks: ids.slice(0, 5), history: [] })),
    { key, ids },
  );
  await page.clock.install({ time: new Date('2026-03-12T10:00:00Z') });
  await visit(page, 'bookmarks/');
  const cards = page.locator('.saved-card');
  await expect(cards).toHaveCount(5);
  await page.clock.pauseAt(new Date('2026-03-12T10:01:00Z'));
  await page.locator('.filter input').fill('alias-1-4');
  await cards.first().dispatchEvent('pointerdown');
  await page.clock.fastForward(250);
  await expect(cards).toHaveCount(5);
  await cards.first().dispatchEvent('pointerup');
  await page.clock.fastForward(250);
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('Entry 4');
  await page.clock.resume();
});
