import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });

function run(command, args, options = {}) {
  const child = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, ...options });
  if (child.error) throw child.error;
  if (child.status !== 0) {
    if (child.stdout) process.stderr.write(child.stdout);
    if (child.stderr) process.stderr.write(child.stderr);
    throw Error('Failed: ' + [command, ...args].join(' '));
  }
}

async function checkStaged() {
  run('git', ['diff', '--cached', '--check']);
  // Include the old path of a rename so a source moved to a guide still triggers code checks.
  const changed = git('diff', '--cached', '--no-renames', '--name-only', '-z')
    .split('\0')
    .filter(Boolean);
  if (!changed.length) return;

  const root = mkdtempSync(join(tmpdir(), 'notes-staged-'));
  try {
    // Use the active index, including partial commits. Never stash, fix or stage the working copy.
    run('git', ['checkout-index', '--all', '--prefix=' + root + '/']);
    run(process.execPath, ['scripts/index-check.mjs', join(root, '.gitignore')]);
    symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'junction');
    const { verifyGuides, isGuide } = await import(
      pathToFileURL(join(root, 'scripts/check-guides.mjs'))
    );
    verifyGuides(git('ls-files', '--cached', '-z').split('\0').filter(Boolean), root);
    if (changed.every(isGuide)) return;

    // Git hooks export repository paths. Fixture repositories must never inherit the parent index.
    const env = { ...process.env };
    for (const key of git('rev-parse', '--local-env-vars').trim().split('\n')) delete env[key];
    for (const task of ['format:check', 'lint', 'prepare:content', 'typecheck', 'test']) {
      console.log('Staged files: npm run ' + task);
      run('npm', ['run', task], { cwd: root, env, shell: process.platform === 'win32' });
    }
  } finally {
    rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  }
}

try {
  await checkStaged();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
