import { spawnSync } from 'node:child_process';

// Inspect the staged contents even when the working copy contains other edits.
const patterns = [
  '-----BEGIN ([A-Z0-9]+ )*PRIVATE KEY-----',
  'gh[pousr]_[[:alnum:]]{36,}',
  'github_pat_[[:alnum:]_]{50,}',
  '(AKIA|ASIA)[A-Z0-9]{16}',
  'npm_[[:alnum:]]{36,}',
  'sk-[[:alnum:]_-]{32,}',
];
function inspect(label, args, noMatch = false) {
  const result = spawnSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  if (noMatch && result.status === 1) return;
  if (result.status !== 0) throw result.error || Error(result.stderr || 'Git index check failed');
  for (const file of result.stdout.split('\0').filter(Boolean)) {
    // Never copy the matched line into build logs.
    console.error(label, JSON.stringify(file));
    process.exitCode = 1;
  }
}

inspect('Ignored path in Git:', [
  'ls-files',
  '-z',
  '--cached',
  '--ignored',
  '--exclude-from=' + (process.argv[2] ?? '.gitignore'),
]);
inspect(
  'Possible private value in:',
  ['grep', '--cached', '-I', '-l', '-z', '-E', '-e', patterns.join('|'), '--'],
  true,
);
