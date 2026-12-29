import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, statSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { workspace } from './workspace.mjs';
import { createSite, starterFiles } from '../scripts/new-site.mjs';

test('the starter manifest lists regular files and excludes articles, translations and experiments', () => {
  const files = starterFiles(readFileSync('scripts/starter.txt', 'utf8'));
  for (const path of files) assert.ok(statSync(path).isFile(), path);
  for (const path of [
    'scripts/new-site.mjs',
    'scripts/starter.txt',
    'docs/.gitkeep',
    'package-lock.json',
    '.github/workflows/site.yml',
  ])
    assert.ok(files.includes(path));
  for (const path of [
    'docs/a/b.md',
    'i18n/zh-Hans/source-hashes.json',
    'blog/draft.md',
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
