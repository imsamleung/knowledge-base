import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';

export function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'notes-fixture-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (name, text) => {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
    return file;
  };
  const note = (file, header = '', text = 'This is a test.') =>
    put(file, '---\ntitle: Fixture\nkind: reference\n' + header + '\n---\n\n' + text + '\n');
  return { root, put, note };
}
