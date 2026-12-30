import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { workspace } from './workspace.mjs';
import { checkGuides } from '../scripts/check-guides.mjs';
import { clean } from '../scripts/clean.mjs';

test('only maintenance guides require lowercase kebab-case Markdown filenames', () => {
  const valid = [
    'README.md',
    'README.zh-Hant.md',
    'AGENTS.md',
    '.github/pull_request_template.md',
    'maintenance/content-guide.md',
    'maintenance/guides/http2.md',
    'maintenance/Diagram.svg',
  ];
  const invalid = ['Page.md', 'two words.md', 'bad_name.md', 'extra--dash.md', 'guide.MD'].map(
    (name) => 'maintenance/' + name,
  );
  const { errors } = checkGuides([...valid, ...invalid], {}, () => '# Example');
  assert.deepEqual(
    errors.map((error) => error.split(':')[0]),
    invalid,
  );
});

test('repo guides use valid script names, case-sensitive paths and localized anchors', () => {
  const files = {
    'README.md': '# Notes\n\n[Help](maintenance/use.md#開始使用)\n\n[Code](src/)\n\n`npm run verify`',
    'src/file.ts': 'export {}',
    'maintenance/use.md': '# 開始使用\n\n[Top](../README.md#notes)',
    'docs/a/note.md': '[This link is handled by the article build](./article.md)',
  };
  const inspect = () => checkGuides(Object.keys(files), { verify: 'test' }, (f) => files[f]);
  assert.deepEqual(inspect(), { count: 2, errors: [] });
  files['README.md'] += '\n\n[Bad](src/File.ts) [Bad](#missing)\n\n```sh\nnpm run retired\n```\n';
  assert.equal(inspect().errors.length, 3);
});

test('project skills have discoverable metadata and use the same link and command checks as guides', () => {
  const path = '.agents/skills/reader-review/SKILL.md';
  const header = '---\nname: reader-review\ndescription: Compare reader changes\n---\n';
  const files = {
    'maintenance/layout.md': '# 取捨',
    [path]: header + '[Layout](../../../maintenance/layout.md#取捨)\n\n`npm run check`',
  };
  const inspect = () => checkGuides(Object.keys(files), { check: 'test' }, (p) => files[p]);
  assert.deepEqual(inspect(), { count: 2, errors: [] });
  files[path] += '\n[Old anchor](../../../maintenance/layout.md#old)\n\n`npm run retired`';
  assert.equal(inspect().errors.length, 2);
  for (const bad of [
    'No front matter',
    header,
    header.replace('reader-review', 'other') + 'Body',
    header.replace('Compare reader changes', '"   "') + 'Body',
    header.replace('Compare reader changes', '[') + 'Body',
  ]) {
    files[path] = bad;
    assert.ok(
      inspect().errors.some((error) => error.includes(path)),
      bad,
    );
  }
});

test('cleanup previews only generated directories and never follows a link or removes Git sources', (t) => {
  const { root, put } = workspace(t);
  const run = (...args) => execFileSync('git', args, { cwd: root });
  run('init', '--quiet', '--initial-branch=main');
  const source = put('docs/topic/source.md', 'Keep');
  const db = put('runtime/data.db', 'Keep');
  const output = put('build/index.html', 'Generated');
  assert.deepEqual(clean(root, true), ['build']);
  assert.ok(existsSync(output));
  assert.deepEqual(clean(root, false), ['build']);
  assert.ok(!existsSync(output));
  put('build/keep.txt', 'Tracked');
  run('add', '--', 'build/keep.txt');
  assert.throws(() => clean(root, true), /tracked/);
  symlinkSync(join(root, 'docs'), join(root, '.generated'), 'junction');
  assert.throws(() => clean(root, true), /unexpected/);
  assert.ok(existsSync(source) && existsSync(db));
});
