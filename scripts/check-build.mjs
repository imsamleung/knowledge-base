import { siteLocation } from './location.mjs';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { load } from 'cheerio';
import site from '../site.json' with { type: 'json' };

const { libraries, routes } = JSON.parse(readFileSync('.generated/library.json', 'utf8'));
const { baseUrl: base, url: origin } = siteLocation(site.repository);
const files = new Set();
for (const raw of readdirSync('build', { recursive: true })) {
  const path = raw.replaceAll('\\', '/');
  const stat = lstatSync('build/' + path);
  assert(!stat.isSymbolicLink(), 'Remove symbolic links from the Pages artifact: ' + path);
  if (stat.isFile()) files.add(path);
}
const errors = [];
const targets = new Map();
const links = [];
const output = (name) => readFileSync('build/' + name, 'utf8');

function checkFallback($) {
  const variants = $('template[data-error-page]');
  assert.equal(variants.length, Object.keys(site.locales).length, 'Missing 404 variant');
  assert.equal(variants.last().attr('data-error-page'), '', 'Default 404 must match last');
  for (const [locale, { htmlLang }] of Object.entries(site.locales)) {
    const path = locale === 'en' ? '' : base + locale + '/';
    const variant = variants.filter((_, el) => $(el).attr('data-error-page') === path);
    assert.equal(variant.length, 1, 'Expected one 404 variant for ' + locale);
    const content = load(variant.html());
    const scripts = content('script[src]');
    assert(scripts.length, 'Missing 404 scripts for ' + locale);
    for (const script of scripts)
      assert(
        content(script)
          .attr('src')
          .startsWith((path || base) + 'assets/'),
        'Wrong 404 bundle',
      );
    if (path) {
      assert.equal(variant.attr('lang'), htmlLang);
      assert.equal(content('#__docusaurus main h1').length, 1, 'Missing 404 content for ' + locale);
      // Check the localized page separately, without counting its title twice.
      variant.remove();
    } else variant.replaceWith(variant.html());
  }
}

function inspect(name) {
  const $ = load(output(name));
  if (name === '404.html') checkFallback($);
  const url = new URL(base + name.replace(/index\.html$/, ''), origin);
  const ids = new Set(
    $('[id]')
      .map((_, n) => $(n).attr('id'))
      .get(),
  );
  if ($('main h1').length !== 1) errors.push(name + ': expected one main title');
  if (!name.endsWith('404.html') && $('link[rel="canonical"]').attr('href') !== url.href)
    errors.push(name + ': incorrect canonical URL');
  targets.set(name, ids);
  for (const node of $(
    'a[href], img[src], script[src], link[rel="stylesheet"], link[rel="alternate"]',
  )) {
    const value = $(node).attr('href') ?? $(node).attr('src');
    if (!value) continue;
    const destination = new URL(value, url);
    if (destination.origin !== origin) continue;
    if (!destination.pathname.startsWith(base)) {
      if (value.startsWith('/')) errors.push(name + ': missing site prefix in ' + value);
      continue;
    }
    let local = decodeURIComponent(destination.pathname.slice(base.length));
    if (name.endsWith('404.html')) local = local.replace(/(^|\/)404(?:\.html)?\/$/, '$1404.html');
    if (!local || local.endsWith('/')) local += 'index.html';
    if (!files.has(local) && files.has(local + '/index.html')) local += '/index.html';
    links.push([name, local, decodeURIComponent(destination.hash.slice(1))]);
  }
  for (const button of $('button[aria-label]'))
    if (!$(button).attr('aria-label')?.trim()) errors.push(name + ': empty button name');
}
for (const file of files) if (file.endsWith('.html')) inspect(file);
for (const [source, target, anchor] of links) {
  if (!files.has(target)) errors.push(source + ': missing ' + target);
  else if (anchor && target.endsWith('.html') && !targets.get(target)?.has(anchor))
    errors.push(source + ': missing ' + target + '#' + anchor);
}
for (const [locale, { htmlLang }] of Object.entries(site.locales)) {
  const prefix = locale === 'en' ? '' : locale + '/';
  for (const page of [
    'index.html',
    '404.html',
    'topics/index.html',
    'bookmarks/index.html',
    'history/index.html',
  ]) {
    const file = prefix + page;
    assert(files.has(file), 'Missing ' + file);
    assert.equal(load(output(file))('html').attr('lang'), htmlLang, file);
  }
  const { notes, topics } = libraries[locale];
  const index = JSON.parse(output(prefix + 'search/' + locale + '.json'));
  assert.deepEqual(
    index.map((row) => row.id),
    notes.map((note) => note.id),
    'Stale index in ' + locale,
  );
  for (const note of notes) {
    const file = prefix + note.href.slice(1) + 'index.html';
    assert(targets.has(file), 'Missing article ' + file);
    if (note.lab && !targets.get(file).has('experiment'))
      errors.push(file + ': lab requires an Experiment');
  }
  for (const entry of index)
    for (const section of entry.sections) {
      const file = prefix + 'docs/' + entry.id + '/index.html';
      if (section.id && !targets.get(file)?.has(section.id))
        errors.push(file + ': missing search anchor ' + section.id);
    }
  for (const topic of topics)
    assert(targets.has(prefix + 'topics/' + topic.id + '/index.html'), 'Missing topic ' + topic.id);
  for (const id of routes) assert(targets.has(prefix + 'docs/' + id + '/index.html'), 'Missing ' + id);
  const actual = [...targets.keys()].filter(
    (n) => n.startsWith(prefix + 'docs/') && !n.startsWith(prefix + 'docs/tags/'),
  );
  assert.equal(actual.length, routes.length, 'Unexpected article in ' + locale);
  if (!routes.length) {
    assert.equal(topics.length + index.length, 0);
    assert.equal(load(output(prefix + 'index.html'))('.topic-card').length, 0);
  }
  console.log(locale, htmlLang, routes.length, 'article routes,', index.length, 'indexed');
}
if (errors.length) throw Error(errors.slice(0, 25).join('\n'));
console.log('Checked', targets.size, 'HTML pages and', links.length, 'local references under', base);
