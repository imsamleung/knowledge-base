import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import { createHash } from 'node:crypto';
import { load } from 'js-yaml';
import { unified } from 'unified';
import { createSlugger, escapeMarkdownHeadingIds, parseMarkdownHeadingId } from '@docusaurus/utils';
import comment from '@slorber/remark-comment';
import { visit } from 'unist-util-visit';
import { expand, annotateTables } from './markdown.mjs';
import parse from 'remark-parse';
import gfm from 'remark-gfm';
import mdx from 'remark-mdx';
import { toString } from 'mdast-util-to-string';
import site from '../site.json' with { type: 'json' };

export function siteLocales(config) {
  const tags = { en: 'en', 'zh-Hant': 'zh-Hant-HK', 'zh-Hans': 'zh-Hans' };
  const hasText = (value) => typeof value === 'string' && value.trim().length > 0;
  for (const [locale, tag] of Object.entries(tags)) {
    const copy = config.locales?.[locale];
    const path = 'site.json locales.' + locale;
    if (copy?.htmlLang !== tag) throw Error(path + '.htmlLang must be ' + tag);
    for (const field of ['label', 'description', 'placeholder'])
      if (!hasText(copy[field])) throw Error(path + '.' + field + ' needs text');
    if (!Array.isArray(copy.heading) || copy.heading.length !== 2 || !copy.heading.every(hasText))
      throw Error(path + '.heading needs two non-empty parts');
  }
  return Object.keys(config.locales);
}

export const locales = siteLocales(site);
export const kinds = ['concept', 'how-to', 'reference', 'tutorial', 'lab'];
export const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
export const json = (file) => (existsSync(file) ? JSON.parse(read(file)) : {});
export const sourceHash = (text) => createHash('sha256').update(text).digest('hex');
export const docRoot = (locale) =>
  locale === 'en' ? 'docs' : 'i18n/' + locale + '/docusaurus-plugin-content-docs/current';
const parser = unified().use(parse).use(gfm).use(comment);
// Register the compatibility comment syntax after MDX, as the site loader does.
const mdxParser = unified().use(parse).use(mdx).use(gfm).use(comment);
const segment = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const titleCase = (id) =>
  id
    .split('-')
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');

export function checkId(id) {
  const parts = id.split('/');
  if (
    parts.length < 2 ||
    parts.some((p) => !segment.test(p)) ||
    ['index', 'readme', parts.at(-2)].includes(parts.at(-1)) ||
    ['tags', 'category', 'constructor', 'prototype'].includes(parts[0])
  )
    throw Error('Use a unique lowercase topic/note path without an extension: ' + id);
}

export function sources(root) {
  if (!existsSync(root)) return [];
  const names = [];
  function visit(dir) {
    for (const item of readdirSync(join(root, dir), { withFileTypes: true })) {
      const file = posix.join(dir, item.name);
      if (item.isSymbolicLink()) throw Error('Content may not be a symbolic link: ' + file);
      if (item.isDirectory()) visit(file);
      else if (/\.mdx?$/i.test(file)) names.push(file);
    }
  }
  visit('');
  return names.sort();
}

// As in Docusaurus, only a trailing, comment-only MDX expression can set an ID.
// Matching the flattened heading would also pick up literal inline code.
function heading(block) {
  const last = block.children.at(-1);
  const program = last?.type === 'mdxTextExpression' && last.data?.estree;
  if (program && !program.body.length && program.comments?.length === 1) {
    const tag = program.comments[0].value.trim().split(' ')[0];
    if (tag.startsWith('#') && tag.length > 1)
      return { text: toString(block.children.slice(0, -1)).trimEnd(), id: tag.slice(1) };
  }
  return parseMarkdownHeadingId(toString(block, { includeHtml: false }));
}

// Separate structural units while keeping adjacent inline text such as **Git**Hub intact.
function searchText(node) {
  if (node.type === 'tableRow') return node.children.map(searchText).join(' · ');
  if (node.type === 'table' || node.type === 'list') return node.children.map(searchText).join(' • ');
  if (node.type === 'listItem' || node.type === 'blockquote')
    return node.children.map(searchText).join(' ');
  return toString(node);
}

function sections(markdown, file) {
  const slugger = createSlugger();
  const chunks = [{ id: '', title: '', body: '' }];
  const anchors = [];
  let summary = '';
  let expanded = markdown;
  const translated = file
    .replaceAll('\\', '/')
    .match(/^(.*?)(?:i18n\/[^/]+\/docusaurus-plugin-content-docs\/current\/)(.+)$/);
  if (markdown.includes('<!--'))
    expanded = expand(
      markdown,
      translated ? read(join(translated[1], 'docs', translated[2])) : undefined,
    );
  const tree = file.endsWith('.mdx')
    ? mdxParser.parse(escapeMarkdownHeadingIds(expanded))
    : parser.parse(expanded);
  annotateTables(tree, expanded);
  const links = [];
  visit(tree, (node) => {
    if (node.type !== 'link' && node.type !== 'definition') return;
    const dest = node.url.split(/[?#]/)[0];
    if (/\.mdx?$/.test(dest) && !dest.includes(':') && !dest.startsWith('//')) links.push(dest);
  });
  for (const block of tree.children) {
    if (block.type === 'html' || block.type === 'definition' || block.type === 'mdxjsEsm') continue;
    if (block.type === 'heading') {
      const { text, id: custom } = heading(block);
      const id = custom ?? slugger.slug(text);
      if (!id || chunks.some((s) => s.id === id))
        throw Error(file + ': missing or duplicate section ' + id);
      if (custom) anchors.push(id);
      chunks.push({ id, title: text.trim().replace(/\s+/g, ' '), body: '' });
    } else {
      const plain = searchText(block).trim().replace(/\s+/g, ' ');
      if (!plain) continue;
      if (!summary && block.type === 'paragraph') summary = plain;
      chunks.at(-1).body += (chunks.at(-1).body ? ' ' : '') + plain;
    }
  }
  return { chunks, links, anchors, summary: Array.from(summary).slice(0, 160).join('') };
}

export function article(file) {
  const text = read(file);
  const match = /^---\n([\s\S]+?)\n---(?:\n|$)([\s\S]*)$/.exec(text);
  if (!match) throw Error(file + ': missing YAML front matter');
  const meta = load(match[1]);
  const body = match[2].trim();
  const fail = (part) => {
    throw Error(file + ': invalid ' + part);
  };
  if (!meta || typeof meta.title !== 'string' || !meta.title.trim()) fail('title');
  if (!kinds.includes(meta.kind)) fail('kind (choose ' + kinds.join(', ') + ')');
  if (meta.id !== undefined || meta.slug !== undefined)
    fail('route override, use the file path for the permanent ID');
  for (const key of ['draft', 'unlisted']) if (key in meta && typeof meta[key] !== 'boolean') fail(key);
  if (!meta.draft && (!body || body.includes('<!-- draft -->'))) fail('body, finish the draft first');
  for (const key of ['tags', 'keywords', 'related', 'prerequisites', 'former_ids']) {
    const list = meta[key] ?? [];
    if (
      !Array.isArray(list) ||
      list.some((value) => typeof value !== 'string' || !value.trim()) ||
      new Set(list).size !== list.length
    )
      fail(key);
    meta[key] = list;
  }
  for (const key of ['description', 'summary', 'difficulty', 'lab'])
    if (key in meta && typeof meta[key] !== 'string') fail(key);
  if (meta.tags.some((t) => !segment.test(t))) fail('tags, use stable lowercase slugs');
  if (meta.sidebar_position !== undefined && !Number.isFinite(meta.sidebar_position))
    fail('sidebar_position');
  if (meta.draft && meta.unlisted) fail('visibility');
  if (meta.last_verified !== undefined) {
    const day = new Date(meta.last_verified + 'T00:00:00Z');
    if (
      typeof meta.last_verified !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(meta.last_verified) ||
      Number.isNaN(day.valueOf()) ||
      day.toISOString().slice(0, 10) !== meta.last_verified
    )
      fail('last_verified, quote a calendar date as YYYY-MM-DD');
  }
  return { meta, ...sections(body, file), hash: sourceHash(text) };
}

function localized(value, locale, fallback) {
  const label = typeof value === 'string' ? value : (value?.[locale] ?? value?.en ?? fallback);
  if (typeof label !== 'string') throw Error('Expected a label for ' + locale);
  return label;
}

function checkTranslation(file, source, translated) {
  for (const field of [
    'kind',
    'tags',
    'draft',
    'unlisted',
    'related',
    'prerequisites',
    'former_ids',
    'lab',
    'sidebar_position',
  ]) {
    if (JSON.stringify(source.meta[field]) !== JSON.stringify(translated.meta[field]))
      throw Error(file + ': keep ' + field + ' identical to English');
  }
  // Local headings can differ. Explicit source links must keep resolving on a locale switch.
  if (!source.meta.draft) {
    const targets = new Set(translated.chunks.map((section) => section.id));
    for (const id of source.anchors)
      if (!targets.has(id)) throw Error(file + ': missing English section target {#' + id + '}');
  }
}

export function compile(root = '.', { preview = false } = {}) {
  const paths = sources(join(root, 'docs'));
  const originals = new Map();
  const ids = new Set();
  const aliases = new Set();
  for (const path of paths) {
    const id = path.replace(/\.mdx?$/, '');
    checkId(id);
    if (ids.has(id)) throw Error('Two files claim ' + id);
    ids.add(id);
    const source = article(join(root, 'docs', path));
    originals.set(path, { id, source });
  }
  const visible = new Set(
    [...originals.values()]
      .filter(({ source }) => !source.meta.unlisted && (!source.meta.draft || preview))
      .map((n) => n.id),
  );
  for (const {
    id,
    source: { meta },
  } of originals.values()) {
    for (const alias of meta.former_ids) {
      checkId(alias);
      if (ids.has(alias) || aliases.has(alias)) throw Error(id + ': conflicting former ID ' + alias);
      aliases.add(alias);
    }
    if (!meta.draft)
      for (const link of [...meta.related, ...meta.prerequisites])
        if (link === id || !visible.has(link)) throw Error(id + ': invalid related note ' + link);
  }
  const libraries = {};
  const indexes = {};
  const translations = {};
  const cache = new Map();
  const get = (file) => {
    if (!cache.has(file)) cache.set(file, json(join(root, file)));
    return cache.get(file);
  };
  for (const locale of locales) {
    const translatedDir = docRoot(locale);
    const records = get('i18n/' + locale + '/source-hashes.json');
    const labels = locale === 'en' ? {} : get(translatedDir + '.json');
    const report = { missing: [], untracked: [], stale: [], obsolete: [] };
    if (locale !== 'en') {
      for (const path of sources(join(root, translatedDir)))
        if (!originals.has(path)) throw Error(locale + ': translation has no source ' + path);
      for (const path of Object.keys(records))
        if (!originals.has(path) || !existsSync(join(root, translatedDir, path)))
          report.obsolete.push(path);
    }
    const topics = new Map();
    const rows = [];
    const notes = [];
    const keys = new Map();
    for (const [path, { id, source }] of originals) {
      const file = join(root, translatedDir, path);
      const fallback = locale !== 'en' && !existsSync(file);
      const current = locale === 'en' || fallback ? source : article(file);
      if (current !== source) checkTranslation(file, source, current);
      if (!source.meta.draft && locale !== 'en') {
        if (fallback) report.missing.push(path);
        else if (!records[path]) report.untracked.push(path);
        else if (records[path] !== source.hash) report.stale.push(path);
      }
      const links = new Set();
      for (const dest of current.links) {
        const target = dest.startsWith('/docs/') ? dest.slice(6) : posix.join(posix.dirname(path), dest);
        const record = originals.get(target);
        if (!source.meta.draft && (!record || record.source.meta.draft)) {
          throw Error(locale + '/' + path + ': missing or unpublished link ' + dest);
        }
        if (record && visible.has(record.id)) links.add(record.id);
      }
      if (!visible.has(id)) continue;
      const [topicId, ...parts] = id.split('/');
      parts.pop();
      const definition = get('docs/' + topicId + '/_topic.json');
      if (!topics.has(topicId)) {
        topics.set(topicId, {
          id: topicId,
          title: localized(definition.title, locale, titleCase(topicId)),
          summary: localized(definition.summary, locale, ''),
          position: definition.position ?? 100,
          icon: definition.icon ?? 'book',
          groups: [],
        });
      }
      const topic = topics.get(topicId);
      const groupId = parts.join('/');
      let group = topic.groups.find((g) => g.id === groupId);
      if (!group) {
        const segments = parts.map((segment, i) => {
          const name = parts.slice(0, i + 1).join('/');
          const settings = get('docs/' + topicId + '/' + name + '/_category_.json');
          const key = settings.key ?? name.replaceAll('/', '--');
          const labelKey = 'sidebar.' + topicId + '.category.' + key;
          if (keys.has(labelKey) && keys.get(labelKey) !== name)
            throw Error('Duplicate category key ' + key);
          keys.set(labelKey, name);
          const title = labels[labelKey]?.message ?? settings.label ?? titleCase(segment);
          return { id: name, key, title, position: settings.position ?? 100 };
        });
        group = {
          id: groupId,
          title: segments.map((s) => s.title).join(' / ') || topic.title,
          segments,
          ids: [],
        };
        topic.groups.push(group);
      }
      const { meta, chunks, summary } = current;
      const words =
        chunks
          .map((c) => c.body)
          .join(' ')
          .match(/\p{Script=Han}|[\p{L}\d]+/gu)?.length ?? 0;
      const note = {
        id,
        topic: topicId,
        group: groupId,
        title: meta.title,
        kind: meta.kind,
        href: '/docs/' + id + '/',
        summary: meta.description || meta.summary || summary,
        tags: meta.tags,
        keywords: meta.keywords,
        related: meta.related,
        links: [...links],
        prerequisites: meta.prerequisites,
        former: meta.former_ids,
        fallback,
        position: meta.sidebar_position ?? 100,
        minutes: Math.max(1, Math.ceil(words / 220)),
        difficulty: meta.difficulty,
        verified: meta.last_verified,
        lab: meta.lab,
      };
      notes.push(note);
      group.ids.push(id);
      rows.push({ id, sections: chunks });
    }
    const order = (a, b) => a.position - b.position || a.id.localeCompare(b.id, 'en');
    const byId = new Map(notes.map((n) => [n.id, n]));
    const ordered = [...topics.values()].sort(order);
    for (const topic of ordered) {
      topic.groups.sort((a, b) => {
        for (let i = 0; i < Math.min(a.segments.length, b.segments.length); i++) {
          const diff = order(a.segments[i], b.segments[i]);
          if (diff) return diff;
        }
        return a.segments.length - b.segments.length;
      });
      for (const group of topic.groups) group.ids.sort((a, b) => order(byId.get(a), byId.get(b)));
    }
    libraries[locale] = { topics: ordered, notes };
    indexes[locale] = rows;
    if (locale !== 'en') translations[locale] = report;
  }
  const routes = [...originals.values()].filter((n) => preview || !n.source.meta.draft).map((n) => n.id);
  return { libraries, indexes, translations, routes };
}
