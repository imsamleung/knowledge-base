import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indexOf } from '../src/core/model.ts';
import { makeSearch, matchesFilter, validIndex } from '../src/core/search.ts';
const topic = { id: 't', title: 'Tools', groups: [] };
const make = (id, title) => ({
  id,
  title,
  topic: 't',
  group: '',
  former: [],
  keywords: [],
  tags: [],
  summary: '',
  href: '/docs/' + id + '/',
});
const library = indexOf({
  topics: [topic],
  notes: [make('t/a', 'Git'), make('t/b', 'Digits'), make('t/c', 'Embedding')],
});
const rows = library.notes.map(({ id }) => ({
  id,
  sections: [
    { id: '', title: '', body: 'Start' },
    { id: 'checks', title: 'Check', body: id === 't/a' ? 'git diff --cached and 設定' : 'Find a digit' },
  ],
}));
const find = makeSearch(library, rows);
test('search requires complete data in a single locale', () => {
  assert.ok(validIndex(rows, library));
  for (const value of [
    undefined,
    {},
    [],
    rows.slice(1),
    [rows[0], rows[0], rows[1]],
    rows.map((row) => ({ ...row, sections: [null] })),
  ])
    assert.equal(validIndex(value, library), false);
});
test('exact headings, questions, short identifiers and quoted strings', () => {
  assert.equal(find('git').hits.length, 1);
  assert.equal(find('Git 是甚麼？').hits[0].anchor, '');
  assert.equal(find('what is git?').hits[0].note.id, 't/a');
  assert.equal(find('"git diff --cached"').hits[0].anchor, 'checks');
  assert.equal(find('"git --cached"').hits.length, 0);
  assert.equal(find('設定').hits[0].anchor, 'checks');
  assert.equal(find('Embedding', 'different').hits.length, 0);
  assert.equal(find('   ').hits.length, 0);
  assert.ok(matchesFilter('.gitignore', 'git'));
  assert.ok(!matchesFilter('digit', 'git'));
});
test('spelling corrections require an unknown term and no direct result', () => {
  assert.equal(find('embeding').corrected, 'embedding');
  assert.equal(find('embeddign').corrected, 'embedding');
  assert.equal(find('"embeding"').hits.length, 0);
  assert.equal(find('gti').corrected, '');
});
