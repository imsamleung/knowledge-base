import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, readFileSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { workspace } from './workspace.mjs';

function checkout(t) {
  const { root, put } = workspace(t);
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'commit.gpgSign', 'false');
  for (const file of [
    '.githooks/pre-commit',
    'scripts/check-staged.mjs',
    'scripts/check-guides.mjs',
    'scripts/index-check.mjs',
  ])
    put(file, readFileSync(file, 'utf8'));
  chmodSync(join(root, '.githooks/pre-commit'), 0o755);
  put('.gitignore', 'node_modules\n');
  put('README.md', '# Example\n');
  put('package.json', '{}');
  git('add', '--', '.gitignore', '.githooks', 'package.json', 'scripts', 'README.md');
  git('-c', 'core.hooksPath=/dev/null', 'commit', '-qm', 'test: prepare checkout');
  git('config', 'core.hooksPath', '.githooks');
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'junction');
  const commit = () =>
    spawnSync('git', ['commit', '-qm', 'test: exercise hook'], { cwd: root, encoding: 'utf8' });
  return { root, put, git, commit };
}

test('the real hook checks the index in both directions without modifying partial edits', (t) => {
  const { root, put, git, commit } = checkout(t);
  const broken = '[Missing](./untracked.md)\n';
  const valid = '# Revised\n';
  put('README.md', broken);
  git('add', '--', 'README.md');
  put('README.md', valid);
  put('untracked.md', '# Work in progress\n');
  const result = commit();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /missing local path .*untracked\.md/);
  assert.equal(git('show', ':README.md'), broken);
  assert.equal(readFileSync(join(root, 'README.md'), 'utf8'), valid);
  git('add', '--', 'README.md');
  put('README.md', broken);
  const accepted = commit();
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.equal(git('show', 'HEAD:README.md'), valid);
  assert.equal(readFileSync(join(root, 'README.md'), 'utf8'), broken);
});

test('a guide rename must include the updated links in localized READMEs', (t) => {
  const { put, git, commit } = checkout(t);
  put('maintenance/layout.md', '# Layout\n');
  put('README.zh-Hant.md', '[版面](maintenance/layout.md#layout)\n');
  git('add', '--', 'maintenance/layout.md', 'README.zh-Hant.md');
  const initial = commit();
  assert.equal(initial.status, 0, initial.stderr);
  git('mv', 'maintenance/layout.md', 'maintenance/site-layout.md');
  put('README.zh-Hant.md', '[版面](maintenance/site-layout.md#layout)\n');
  const rejected = commit();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /README\.zh-Hant\.md.*missing local path maintenance\/layout\.md/);
  git('add', '--', 'README.zh-Hant.md');
  const accepted = commit();
  assert.equal(accepted.status, 0, accepted.stderr);
});

test('an unstaged ignore change cannot conceal an ignored file in the index', (t) => {
  const { put, git, commit } = checkout(t);
  put('private.db', 'fixture');
  git('add', '--', 'private.db');
  put('.gitignore', 'node_modules\n*.db\n');
  git('add', '--', '.gitignore');
  put('.gitignore', 'node_modules\n');
  const rejected = commit();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /Ignored path in Git: "private\.db"/);
});

test('the hook runs formatting on staged sources before more expensive checks', (t) => {
  const { put, git, commit } = checkout(t);
  put('package.json', JSON.stringify({ scripts: { 'format:check': 'prettier --check sample.ts' } }));
  put('sample.ts', 'export const value=1\n');
  git('add', '--', 'package.json', 'sample.ts');
  put('sample.ts', 'export const value = 1;\n');
  const rejected = commit();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /sample\.ts/);
  assert.doesNotMatch(rejected.stderr, /Staged files: npm run lint/);
  assert.equal(git('show', ':sample.ts'), 'export const value=1\n');
});
