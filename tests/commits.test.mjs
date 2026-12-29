import assert from 'node:assert/strict';
import test from 'node:test';
import { validateMessage } from '../scripts/commits.mjs';

test('Conventional subjects accept focused scopes, messages in Chinese and breaking changes', () => {
  for (const message of [
    'feat(reader): retain section focus',
    'fix: 修正搜尋的鍵盤焦點',
    'refactor(content)!: rename the route key\n\nBREAKING CHANGE: use id',
    'ci(actions): bump actions/checkout',
    'docs: describe translation checks',
  ])
    assert.equal(validateMessage(message), null);
});

test('ambiguous and truncated headers are rejected before commit', () => {
  for (const subject of [
    '',
    'update',
    'feat:  extra',
    'fix(x): patch.',
    'Feat: test',
    'ci: test\nbody',
    'chore(scope with spaces): task',
    'feat: ' + 'a'.repeat(67),
    'docs: hello\tworld',
  ]) {
    assert.ok(validateMessage(subject), subject);
  }
});
