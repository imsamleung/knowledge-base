import assert from 'node:assert/strict';
import test from 'node:test';
import { siteLocation } from '../scripts/location.mjs';

test('a starter uses a local origin until a GitHub repository or custom site is selected', () => {
  const repository = 'local/field-notes';
  assert.equal(siteLocation(repository, {}).url, 'http://127.0.0.1:4317');
  const project = siteLocation(repository, { GITHUB_REPOSITORY: 'Author/Project' });
  assert.equal(project.baseUrl, '/Project/');
  assert.equal(project.url, 'https://author.github.io');
  assert.equal(siteLocation('Author/author.github.io', {}).baseUrl, '/');
  const custom = siteLocation(repository, {
    SITE_URL: 'https://notes.example',
    SITE_BASE_URL: '/guides/v1/',
  });
  assert.equal(custom.baseUrl, '/guides/v1/');
  assert.equal(custom.url, 'https://notes.example');
});
test('invalid origins and ambiguous deployment paths stop before rendering', () => {
  for (const prefix of ['relative/', '/missing', '/x/../a/', '//', '/a?a=1/', '/./'])
    assert.throws(() => siteLocation('owner/project', { SITE_BASE_URL: prefix }));
  for (const url of [
    'https://notes.example/',
    'https://notes.example/path',
    'ftp://example.org',
    'mailto:user@example.org',
  ])
    assert.throws(() => siteLocation('owner/project', { SITE_URL: url }));
  for (const repository of ['../project', 'norepo', 'a/b/c', 'a/..'])
    assert.throws(() => siteLocation(repository, {}));
});
