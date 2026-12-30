import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, statSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { workspace } from './workspace.mjs';
import { checkGuides } from '../scripts/check-guides.mjs';
import { createSite, starterFiles, starterGuide } from '../scripts/new-site.mjs';

test('the starter manifest lists regular files and excludes articles, translations and experiments', () => {
  const files = starterFiles(readFileSync('scripts/starter.txt', 'utf8'));
  for (const path of files) assert.ok(statSync(path).isFile(), path);
  for (const path of [
    'scripts/new-site.mjs',
    'scripts/starter.txt',
    'docs/.gitkeep',
    'maintenance/DESIGN.md',
    'package-lock.json',
    '.github/workflows/site.yml',
  ])
    assert.ok(files.includes(path));
  for (const path of [
    'docs/a/b.md',
    'i18n/zh-Hans/source-hashes.json',
    'blog/draft.md',
    '.agents/skills/example/SKILL.md',
    '.codex/config.toml',
    'src/labs/a/Details.tsx',
    '.git/config',
    '../site.json',
    '/root',
    'a\\b',
    './foo',
    'file\nfile',
  ])
    assert.throws(() => starterFiles(path));
});

test('starter guides keep working links and commands without the source setup prompts', () => {
  const read = (file) => readFileSync(file, 'utf8');
  const files = starterFiles(read('scripts/starter.txt'));
  const scripts = JSON.parse(read('package.json')).scripts;
  const { errors } = checkGuides(files, scripts, (file) => {
    const guide = starterGuide(file, read(file));
    assert.doesNotMatch(guide, /source-only:|npm run new:site/, file);
    assert.doesNotMatch(guide, /\r?\n\r?\n$/, file + ' ends with a blank line');
    return guide;
  });
  assert.deepEqual(errors, []);
});

test('only shared guidance is copied into a new site', () => {
  const source =
    '# Notes\n<!-- source-only:start -->\nLocal instructions\n<!-- source-only:end -->\nShared\n';
  assert.equal(starterGuide('AGENTS.md', source), '# Notes\nShared\n');
  assert.equal(starterGuide('README.md', source), source);
});

test('the design guide can be reused and rejects unbalanced source-only sections', () => {
  const copy = (text) => starterGuide('maintenance/DESIGN.md', text);
  const start = '<!-- source-only:start -->\r\n';
  const end = '<!-- source-only:end -->\r\n';
  const shared = '# Design\r\n\r\n## Layout\r\n';
  const section = start + 'Setup\r\n' + end;
  assert.equal(copy(section + shared + section), shared);
  assert.equal(copy(shared), shared);
  assert.throws(() => copy(start + shared), /Unclosed/);
  assert.throws(() => copy(start + section + end), /Nested/);
  assert.throws(() => copy(end + shared), /Unexpected/);
});

test('a starter snapshots only allowed files into a new repository and refuses overwrites', (t) => {
  const { root, put } = workspace(t);
  const source = join(root, 'source');
  const destination = join(root, 'my-notes');
  const run = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  const files = {
    'site.json': JSON.stringify({ title: 'Example', repository: 'user/notes', storage: 'original' }),
    'package.json': JSON.stringify({ name: 'notes' }),
    'package-lock.json': JSON.stringify({ name: 'notes', packages: { '': { name: 'notes' } } }),
    'docs/.gitkeep': '',
    '.githooks/commit-msg': '#!/bin/sh\nexit 0\n',
    'README.md': '# Example\n\nhttp://127.0.0.1:4317/notes/zh-Hant/\n',
    'maintenance/DESIGN.md':
      '# Design\n<!-- source-only:start -->\n## Setup\n<!-- source-only:end -->\n## Copy\n',
  };
  const names = [...Object.keys(files), 'scripts/starter.txt'];
  for (const [name, content] of Object.entries(files)) put('source/' + name, content);
  chmodSync(join(source, '.githooks/commit-msg'), 0o755);
  put('source/scripts/starter.txt', names.join('\n'));
  put('source/docs/a/b.md', 'A committed note.');
  put('source/private.txt', 'Personal data.');
  run(source, 'init', '--quiet', '--initial-branch=main');
  run(source, 'add', '--', ...names, 'docs/a/b.md');
  run(
    source,
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    '-c',
    'commit.gpgSign=false',
    '-c',
    'core.hooksPath=/dev/null',
    'commit',
    '--quiet',
    '-m',
    'test: create fixture',
  );
  put('source/site.json', 'Uncommitted changes');
  assert.throws(() => createSite(source, join(source, 'example'), 'Nested'), /outside/);
  assert.throws(() => createSite(source, join(root, 'original'), 'Conflict'), /distinct/);
  assert.throws(() => createSite(source, join(root, 'bad name'), 'Test'), /kebab/);
  symlinkSync(source, join(root, 'alias'), 'junction');
  assert.throws(() => createSite(source, join(root, 'alias', 'inner'), 'Nested'), /outside/);
  createSite(source, destination, 'My Notes');
  assert.throws(() => createSite(source, destination, 'Changed'), /EEXIST/);
  const read = (file) => readFileSync(join(destination, file), 'utf8');
  assert.equal(read('README.md'), '# My Notes\n\nhttp://127.0.0.1:4317/my-notes/zh-Hant/\n');
  assert.equal(read('maintenance/DESIGN.md'), '# Design\n## Copy\n');
  assert.equal(JSON.parse(read('site.json')).storage, 'my-notes');
  assert.equal(JSON.parse(read('site.json')).repository, 'local/my-notes');
  assert.equal(JSON.parse(read('package.json')).name, 'my-notes');
  assert.equal(JSON.parse(read('package-lock.json')).packages[''].name, 'my-notes');
  assert.ok(statSync(join(destination, '.githooks/commit-msg')).mode & 0o111);
  assert.ok(!existsSync(join(destination, 'docs/a/b.md')));
  assert.ok(!existsSync(join(destination, 'private.txt')));
  assert.equal(run(destination, 'branch', '--show-current'), 'main');
  assert.equal(run(destination, 'rev-list', '--all', '--count'), '0');
  assert.equal(run(destination, 'remote'), '');
});
