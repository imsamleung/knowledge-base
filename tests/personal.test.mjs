import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStore,
  initial,
  exportLists,
  parseLists,
  visit,
  setBookmark,
  mergeLists,
  remove,
  restore,
} from '../src/core/personal.ts';

function local() {
  let value = null;
  let blocked = false;
  const store = createStore('test', new Map(), () => ({
    getItem: () => value,
    setItem: (_, text) => {
      if (blocked) throw Error('full');
      value = text;
    },
  }));
  return {
    store,
    load: () => value,
    replace: (text) => {
      value = text;
    },
    block: (v) => {
      blocked = v;
    },
  };
}
test('history is distinct, dated locally and capped at 50 across re-visits', () => {
  let data = initial.data;
  for (let i = 0; i < 53; i++) data = visit('a/' + i, 100 + i)(data);
  data = visit('a/4', 200)(data);
  assert.equal(data.history.length, 50);
  assert.equal(data.history[0], 'a/4');
  assert.equal(data.visitedAt['a/4'], 200);
  assert.equal(Object.keys(data.visitedAt).length, 50);
  assert.ok(!exportLists(data).includes('visitedAt'));
});
test('a new visit, removal and undo preserve concurrent bookmarks and valid unknown IDs', () => {
  const { store, replace } = local();
  store.refresh();
  store.change(setBookmark('a/one', true));
  const before = store.get().data;
  replace(JSON.stringify({ ...before, bookmarks: ['b/two', 'a/one'] }));
  store.change(remove('bookmarks', 'a/one'));
  store.change(restore('bookmarks', before, 'a/one'));
  assert.deepEqual(store.get().data.bookmarks, ['a/one', 'b/two']);
});
test('undoing a full history clear keeps visits made in another tab ahead of older entries', () => {
  let before = initial.data;
  for (let i = 1; i <= 50; i++) before = visit('note/' + i, i)(before);
  const cleared = remove('history')(before);
  const newer = visit('note/51', 52)(visit('note/4', 51)(cleared));
  const after = restore('history', before)(newer);
  assert.deepEqual(after.history.slice(0, 3), ['note/51', 'note/4', 'note/50']);
  assert.equal(after.history.length, 50);
  assert.equal(after.history.at(-1), 'note/2');
  assert.equal(after.visitedAt['note/4'], 51);
  assert.equal(after.visitedAt['note/51'], 52);
  assert.ok(!Object.hasOwn(after.visitedAt, 'note/1'));
});
test('undoing a single history removal respects revisits and other removals', () => {
  let before = initial.data;
  for (const [i, id] of ['a', 'b', 'c', 'd'].entries()) before = visit(id, i)(before);
  const undo = restore('history', before, 'c');
  const removed = remove('history', 'c')(before);
  assert.deepEqual(undo(removed), before);
  const concurrent = visit('e', 7)(visit('a', 6)(remove('history', 'd')(removed)));
  assert.deepEqual(undo(concurrent).history, ['e', 'a', 'c', 'b']);
  const revisited = visit('c', 8)(concurrent);
  assert.deepEqual(undo(revisited), revisited);
});
test('a blocked write retries only against the same baseline', () => {
  const { store, replace, block, load } = local();
  block(true);
  store.change(visit('a', 1));
  assert.equal(store.get().issue, 'write');
  block(false);
  store.change(setBookmark('b', true));
  assert.deepEqual(parseLists(load()).history, ['a']);
  block(true);
  store.change(visit('c', 2));
  const different = exportLists(initial.data);
  replace(different);
  block(false);
  store.change(visit('d', 3));
  assert.equal(store.get().issue, 'conflict');
  assert.equal(load(), different);
});
test('unsupported and unreadable values survive future updates', () => {
  for (const value of ['{', 'null', '{"version":3}', '{"version":2,"history":[],"bookmarks":[1]}']) {
    const { store, replace, load } = local();
    replace(value);
    store.refresh();
    store.change(visit('x', 5));
    assert.equal(store.get().issue, 'format');
    assert.equal(load(), value);
  }
  const store = createStore('test', new Map(), () => {
    throw Error('unavailable');
  });
  store.change(visit('x', 3));
  assert.equal(store.get().issue, 'read');
});
test('import is idempotent, respects renamed IDs and keeps existing priorities', () => {
  const data = visit('live', 7)(initial.data);
  const incoming = parseLists(
    '{"version":2,"history":["old","new"],"bookmarks":["old","new"]}',
    new Map([['old', 'new']]),
  );
  const merged = mergeLists(incoming)(data);
  assert.deepEqual(merged.history, ['live', 'new']);
  assert.deepEqual(merged.bookmarks, ['new']);
  assert.deepEqual(mergeLists(incoming)(merged), merged);
});
