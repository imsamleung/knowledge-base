import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compile, docRoot, checkId, siteLocales } from '../scripts/library.mjs';
import site from '../site.json' with { type: 'json' };
import { workspace } from './workspace.mjs';
import { tagSuggestions } from '../src/core/model.ts';

test('recommendations need a tag that distinguishes notes in the current topic', () => {
  const entry = (id, tags) => ({ id, tags, topic: id.split('/')[0] });
  const source = entry('maps/overview', ['guide', 'ports']);
  const unrelated = entry('maps/hills', ['guide', 'height']);
  const close = entry('maps/quays', ['guide', 'ports']);
  const linked = entry('maps/tides', ['guide', 'ports']);
  const other = entry('ships/boats', ['ports']);
  const notes = [source, unrelated, close, linked, other];
  source.links = [linked.id];
  assert.deepEqual(tagSuggestions(source, notes), [close, other]);
  assert.deepEqual(tagSuggestions(unrelated, notes), []);
  assert.deepEqual(tagSuggestions(other, notes), [source, close, linked]);
  assert.deepEqual(tagSuggestions(source, [source, close]), []);
});

test('each edition supplies its language tag and the copy used by the homepage', () => {
  assert.deepEqual(siteLocales(site), ['en', 'zh-Hant', 'zh-Hans']);
  const config = structuredClone(site);
  const hk = config.locales['zh-Hant'];
  for (const [field, bad] of [
    ['htmlLang', 'zh-Hant'],
    ['label', ''],
    ['description', null],
    ['placeholder', '  '],
    ['heading', ['one part']],
    ['heading', ['Title', '']],
  ]) {
    config.locales['zh-Hant'] = { ...hk, [field]: bad };
    assert.throws(() => siteLocales(config), new RegExp('zh-Hant.*' + field));
  }
  delete config.locales['zh-Hant'];
  assert.throws(() => siteLocales(config), /zh-Hant/);
});

test('a completely empty source produces no routes, topics or search results in any locale', (t) => {
  const { root } = workspace(t);
  const { libraries, indexes, routes } = compile(root);
  assert.deepEqual(Object.keys(libraries), ['en', 'zh-Hant', 'zh-Hans']);
  assert.deepEqual(routes, []);
  for (const locale of Object.keys(libraries)) {
    assert.deepEqual(libraries[locale], { topics: [], notes: [] });
    assert.deepEqual(indexes[locale], []);
  }
});

test('drafts stay private and unlisted documents only have a direct route', (t) => {
  const { root, note } = workspace(t);
  note('docs/x/idea.md', 'draft: true', '');
  note('docs/x/link.md', 'unlisted: true');
  const data = compile(root);
  assert.deepEqual(data.routes, ['x/link']);
  assert.equal(data.libraries.en.notes.length, 0);
  assert.equal(data.indexes['zh-Hant'].length, 0);
  assert.equal(compile(root, { preview: true }).libraries.en.notes[0].id, 'x/idea');
});

test('the first note creates localized navigation, with English fallback and section anchors', (t) => {
  const { root, note, put } = workspace(t);
  put('docs/dev/_topic.json', JSON.stringify({ title: { en: 'Tools', 'zh-Hans': '工具' } }));
  put('docs/dev/shell/_category_.json', '{"label":"Shell","key":"cli"}');
  put(docRoot('zh-Hans') + '.json', '{"sidebar.dev.category.cli":{"message":"终端"}}');
  const file = 'dev/shell/list.md';
  note('docs/' + file, 'tags: [tool]', 'Overview\n\n## Options {#flags}\n\nLook for a flag.');
  note(docRoot('zh-Hans') + '/' + file, 'tags: [tool]', '选项\n\n## 参数 {#flags}\n\n查看参数。');
  const data = compile(root);
  const zh = data.libraries['zh-Hans'];
  assert.equal(zh.topics[0].title, '工具');
  assert.equal(zh.topics[0].groups[0].title, '终端');
  assert.equal(zh.notes[0].fallback, false);
  assert.equal(data.libraries['zh-Hant'].notes[0].fallback, true);
  assert.equal(data.indexes['zh-Hans'][0].sections[1].id, 'flags');
  assert.deepEqual(data.translations['zh-Hant'].missing, [file]);
  assert.deepEqual(data.translations['zh-Hans'].untracked, [file]);
});

test('published translations retain explicit section targets without forcing translated headings or order', (t) => {
  const { root, note } = workspace(t);
  note('docs/reader/item.md', '', '## About\n\n## Use {#usage}\n\n## Lookup {#lookup}');
  const path = docRoot('zh-Hant') + '/reader/item.md';
  note(path, '', '## 簡介\n\n## 使用 {#usage}\n\n## 查閱 {#wrong}');
  assert.throws(() => compile(root), /zh-Hant.*item\.md.*#lookup/);
  note(path, '', '## 查閱 {#lookup}\n\n## 介紹\n\n## 使用 {#usage}\n\n## 例子');
  const { libraries } = compile(root);
  assert.equal(libraries['zh-Hant'].notes[0].fallback, false);
  assert.equal(libraries['zh-Hans'].notes[0].fallback, true);
});

test('search separates table cells, rows and list items without splitting inline terms', (t) => {
  const { root, note } = workspace(t);
  for (const extension of ['md', 'mdx']) {
    note(
      'docs/tools/compare-' + extension + '.' + extension,
      '',
      [
        '## Methods {#methods}',
        '',
        '| 方法 | 保留甚麼 |',
        '| --- | --- |',
        '| **Squash** | One commit |',
        '| Merge | `PR`s |',
        '',
        '- Check **Git**Hub',
        '- Try `git diff`',
      ].join('\n'),
    );
  }
  const { indexes } = compile(root);
  for (const entry of indexes.en) {
    assert.equal(
      entry.sections[1].body,
      '方法 · 保留甚麼 • Squash · One commit • Merge · PRs Check GitHub • Try git diff',
    );
  }
});

test('search skips MDX module declarations but keeps visible import examples', (t) => {
  const { root, note } = workspace(t);
  note(
    'docs/tools/example.mdx',
    '',
    [
      "import Chart from '@site/src/labs/tools/Chart'",
      'export const buildOnly = true',
      'A visible introduction.',
      '<Chart />',
      "```js\nimport example from 'public-example'\n```",
    ].join('\n\n'),
  );
  const { indexes } = compile(root);
  for (const [entry] of Object.values(indexes)) {
    const text = entry.sections[0].body;
    assert.doesNotMatch(text, /@site|buildOnly/);
    assert.match(text, /A visible introduction/);
    assert.match(text, /import example from 'public-example'/);
  }
});

test('explicit headings keep their IDs and readable titles in Markdown and MDX', (t) => {
  const { root, note } = workspace(t);
  for (const [locale, title] of [
    ['en', 'Lookup'],
    ['zh-Hant', '查閱'],
    ['zh-Hans', '查询'],
  ]) {
    const dir = docRoot(locale) + '/tools/';
    note(dir + 'list.md', '', '## ' + title + ' <!-- #list -->');
    note(
      dir + 'read.mdx',
      '',
      [
        '## **' + title + '** {/* #lookup */}',
        '## ' + title + ' {#classic}',
        '## ' + title + ' {/*#compact*/}',
        '## Example `{/* #literal */}`',
        '```mdx\n## Sample {/* #fake */}\n```',
      ].join('\n\n'),
    );
  }
  const { indexes } = compile(root);
  for (const [locale, [md, mdx]] of Object.entries(indexes)) {
    const title = { en: 'Lookup', 'zh-Hant': '查閱', 'zh-Hans': '查询' }[locale];
    assert.deepEqual(md.sections[1], { id: 'list', title, body: '' });
    assert.deepEqual(
      mdx.sections.slice(1, 4).map((s) => [s.id, s.title]),
      [
        ['lookup', title],
        ['classic', title],
        ['compact', title],
      ],
    );
    assert.equal(mdx.sections.length, 5);
    assert.equal(mdx.sections[4].title, 'Example {/* #literal */}');
    assert.match(mdx.sections[4].body, /#fake/);
  }
});

test('missing translated MDX targets and mixed-syntax duplicates fail before building', (t) => {
  const { root, note } = workspace(t);
  const path = '/tools/reader.mdx';
  note('docs' + path, '', '## Example {/* #result */}');
  note(docRoot('zh-Hant') + path, '', '## 範例 {/* #different */}');
  assert.throws(() => compile(root), /zh-Hant.*reader\.mdx.*#result/);
  note('docs' + path, '', '## Start {#result}\n\n## End {/* #result */}');
  assert.throws(() => compile(root), /duplicate section result/);
});

test('ambiguous identities, duplicate aliases and broken references fail early', (t) => {
  for (const id of [
    'x',
    '../file',
    'x/../a',
    'a//b',
    'a/_b',
    'dev/UP',
    'x/index',
    'x/x',
    'tags/y',
    '/a/b',
  ])
    assert.throws(() => checkId(id));
  const { root, note } = workspace(t);
  note('docs/topic/first.md', 'related: [topic/next]');
  assert.throws(() => compile(root), /invalid related/);
  note('docs/topic/next.md', 'former_ids: [topic/first]');
  assert.throws(() => compile(root), /conflicting former ID/);
  note('docs/topic/next.md', 'tags: [tag]');
  note(docRoot('zh-Hant') + '/topic/next.md', 'tags: [changed]');
  assert.throws(() => compile(root), /keep tags/);
});

test('draft CLI refuses overwrites, isolates translation work and detects stale reviews', (t) => {
  const { root, put } = workspace(t);
  const run = (...args) =>
    execFileSync(process.execPath, [join(process.cwd(), 'scripts/note.mjs'), ...args], {
      cwd: root,
      stdio: 'pipe',
    });
  run('how-to', 'tools/check', 'Inspect "changes"');
  const path = 'tools/check.md';
  const draft = readFileSync(join(root, 'docs', path), 'utf8');
  assert.throws(() => run('how-to', 'tools/check', 'Overwrite'));
  assert.equal(compile(root).routes.length, 0);
  assert.throws(() => run('concept', '../escape', 'Title'));
  assert.throws(() => run('record', 'zh-Hant', 'tools/check'));
  const body = draft.replace('draft: true\n', '').replace('<!-- draft -->', 'Body');
  put('docs/' + path, body);
  run('translate', 'zh-Hant', 'tools/check');
  assert.ok(existsSync(join(root, 'i18n/zh-Hant/drafts', path)));
  assert.equal(compile(root).libraries['zh-Hant'].notes[0].fallback, true);
  put(docRoot('zh-Hant') + '/' + path, body.replace('Body', '內容'));
  run('record', 'zh-Hant', 'tools/check');
  assert.deepEqual(compile(root).translations['zh-Hant'].untracked, []);
  put('docs/' + path, body + 'Changed.\n');
  assert.deepEqual(compile(root).translations['zh-Hant'].stale, [path]);
});

test('checked article links use the actual extension, allow fallback and reject missing or draft targets', (t) => {
  const { root, note } = workspace(t);
  note('docs/lookup/source.md', '', '[Another](./dest.md#test) and [again][d]\n\n[d]: dest.md');
  assert.throws(() => compile(root), /unpublished link/);
  note('docs/lookup/dest.md', 'draft: true');
  assert.throws(() => compile(root), /unpublished link/);
  note('docs/lookup/dest.md', '', '## Section {#test}');
  const path = docRoot('zh-Hant') + '/lookup/source.md';
  note(path, '', '[參考](./dest.md#test)');
  const result = compile(root);
  for (const edition of Object.values(result.libraries))
    assert.deepEqual(edition.notes.find((n) => n.id === 'lookup/source').links, ['lookup/dest']);
  note(path, '', '[參考](./dest.mdx)');
  assert.throws(() => compile(root), /zh-Hant.*dest.mdx/);
});

test('a checked date is a real day, including the leap year boundary', (t) => {
  const { root, note } = workspace(t);
  note('docs/lookup/source.md', 'last_verified: "2025-02-29"');
  assert.throws(() => compile(root), /last_verified/);
  note('docs/lookup/source.md', 'last_verified: "2024-02-29"');
  assert.equal(compile(root).libraries.en.notes[0].verified, '2024-02-29');
});
