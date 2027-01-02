import { readFileSync, writeFileSync } from 'node:fs';
import { load } from 'cheerio';
import { siteLocation } from './location.mjs';
import site from '../site.json' with { type: 'json' };

// Pages serves one root 404 for every missing path. Each edition has its own
// React bundle, translations and search catalog. Select them before hydration
// so the address and HTTP status survive and the entire page uses one locale.
const { baseUrl } = siteLocation(site.repository);
const file = 'build/404.html';
const root = load(readFileSync(file, 'utf8'));
const client = 'head script[src]';
const metadata = 'head [data-rh], head link[rel=stylesheet]';

function start() {
  const templates = [...document.querySelectorAll('template[data-error-page]')];
  const selected = templates.find((item) => location.pathname.startsWith(item.dataset.errorPage));
  const fragment = selected.content;
  if (selected.lang) {
    document.documentElement.lang = selected.lang;
    document.querySelectorAll('head [data-rh], head link[rel=stylesheet]').forEach((el) => el.remove());
    document.getElementById('__docusaurus').replaceWith(fragment.getElementById('__docusaurus'));
  }
  for (const script of fragment.querySelectorAll('script[src]')) {
    const entry = document.createElement('script');
    entry.async = false;
    entry.src = script.getAttribute('src');
    script.replaceWith(entry);
  }
  document.head.append(fragment);
  templates.forEach((item) => item.remove());
}

function variant(page, path, lang) {
  const scripts = page(client);
  const app = page('body > #__docusaurus');
  if (!scripts.length || app.length !== 1)
    throw Error('Missing Docusaurus entry point in ' + path + '404.html');
  const content = lang ? page.html(page(metadata)) + page.html(app) : '';
  const template = root('<template>' + content + page.html(scripts) + '</template>');
  template.attr('data-error-page', path);
  if (lang) template.attr('lang', lang);
  root('body').append(template);
  scripts.remove();
}

for (const [locale, config] of Object.entries(site.locales)) {
  if (locale === 'en') continue;
  const page = load(readFileSync('build/' + locale + '/404.html', 'utf8'));
  variant(page, baseUrl + locale + '/', config.htmlLang);
}
variant(root, '');
root('body').append('<script>(' + start.toString() + ')()</script>');
writeFileSync(file, root.html());
