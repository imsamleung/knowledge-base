import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fixture } from './fixture.mjs';

const mode = process.argv[2];
if (!['empty', 'first', 'reader', 'scale'].includes(mode)) throw Error('Unknown test scenario');
const root = mkdtempSync(join(tmpdir(), 'notes-' + mode + '-'));
const env = {
  ...process.env,
  NOTES_TEST_ROOT: root,
  NOTES_SCENARIO: mode === 'empty' ? 'site' : mode,
  NOTES_TEST_PORT:
    process.env.NOTES_TEST_PORT || String({ empty: 4372, first: 4373, reader: 4374, scale: 4375 }[mode]),
};
try {
  fixture(root, mode);
  const run = (args, cwd = root) => execFileSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  run(['scripts/prepare.mjs']);
  const build = [resolve('node_modules/@docusaurus/core/bin/docusaurus.mjs'), 'build'];
  if (mode === 'scale') build.push('--locale', 'en');
  run(build);
  if (mode !== 'scale') {
    run(['scripts/build-404.mjs']);
    run(['scripts/check-build.mjs']);
  }
  run([resolve('node_modules/typescript/bin/tsc'), '--noEmit']);
  run(['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(3)], process.cwd());
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 3 });
}
