import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indexOf } from '../src/core/model.ts';
import {
  makeSearch,
  matchesFilter,
  matchRanges,
  matchingMetadata,
  validIndex,
} from '../src/core/search.ts';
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
test('only hidden matches need a tag, keyword or path beside a result', () => {
  const note = {
    ...make('t/archived-item', 'Look up a value'),
    tags: ['inspect', 'sample'],
    keywords: ['test-token', 'unrelated', 'inspect'],
  };
  assert.equal(matchingMetadata(note, 'inspect', note.title), '#inspect');
  assert.equal(matchingMetadata(note, 'inspect', 'Inspect one row'), '');
  assert.equal(matchingMetadata(note, 'test-token value', note.title), 'test-token');
  assert.equal(matchingMetadata(note, 'archived-item', note.title), note.href);
  assert.equal(matchingMetadata(note, 'inspect test-token', 'test-token'), '#inspect');
  assert.equal(matchingMetadata(note, 'xyz', note.title), '');
});

test('highlighting follows search boundaries and preserves the original text', () => {
  const marked = (text, query) => matchRanges(text, query).map(([start, end]) => text.slice(start, end));
  assert.deepEqual(marked('digit .Gitignore git', 'what is Git?'), ['Git', 'git']);
  assert.deepEqual(marked('查閱 CompletableFuture', '什麼是ＣｏｍｐｌｅｔａｂｌｅＦｕｔｕｒｅ？'), [
    'CompletableFuture',
  ]);
  assert.deepEqual(marked('A  B, C++ and .*', '"a b" C++ .*'), ['A  B', 'C++', '.*']);
  assert.deepEqual(marked('   ﬂow Field FIELDS', 'flow fields field'), ['ﬂow', 'Field', 'FIELDS']);
  assert.deepEqual(marked('ﬂow  test', 'flow'), ['ﬂow']);
  assert.deepEqual(marked('Résumé  結果', 'résumé 結果'), ['Résumé', '結果']);
  assert.deepEqual(marked('unchanged', ''), []);
});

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
