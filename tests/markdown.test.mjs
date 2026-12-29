import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, docRoot } from '../scripts/library.mjs';
import { expand } from '../scripts/markdown.mjs';
import { workspace } from './workspace.mjs';

test('named blocks keep executable contents and ignore lookalikes inside code', () => {
  const code = '```bash local\necho result\n```';
  const source = '<!-- shared: output -->\n\n' + code;
  assert.equal(expand('<!-- include: output -->', source), code);
  assert.throws(() => expand('<!-- include: missing -->', source), /Unknown/);
  assert.throws(() => expand(source + '\n\n' + source), /one named/);
  const fenced = '```text\n<!-- include: missing -->\n```';
  assert.equal(expand(fenced, source), fenced);
});

test('copy tables require a single value and a second column', (t) => {
  const { root, note } = workspace(t);
  const path = 'docs/cli/check.md';
  const header = '<!-- copy-column -->\n| Key | Meaning |\n|---|---|\n';
  note(path, '', header + '| `A` | First |');
  assert.doesNotThrow(() => compile(root));
  note(path, '', header + '| A | Other |');
  assert.throws(() => compile(root), /single inline/);
  note(path, '', '| A | |\n|---|---|\n| 2 | text |');
  assert.throws(() => compile(root), /heading/);
});

test('translations search the same code and keep relationships when the destination is English-only', (t) => {
  const { root, note } = workspace(t);
  note('docs/cli/check.md', '', '<!-- shared: line -->\n\n```sh\necho sample\n```');
  note('docs/cli/other.md');
  note(docRoot('zh-Hant') + '/cli/check.md', '', '[連結](other.md)\n\n<!-- include: line -->');
  const data = compile(root);
  assert.deepEqual(data.libraries['zh-Hant'].notes[0].links, ['cli/other']);
  assert.match(data.indexes['zh-Hant'][0].sections[0].body, /echo sample/);
});
