import assert from 'node:assert/strict';
import test from 'node:test';
import { siteLocation } from '../scripts/location.mjs';

test('Pages uses the configured repository unless Actions or a custom address overrides it', () => {
  const repository = 'Owner/notes';
  const configured = siteLocation(repository, {});
  assert.equal(configured.baseUrl, '/notes/');
  assert.equal(configured.url, 'https://owner.github.io');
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
