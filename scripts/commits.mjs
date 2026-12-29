import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const header =
  /^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(?:\([a-z0-9]+(?:-[a-z0-9]+)*\))?!?: \S.*$/u;

export function validateMessage(message) {
  const [subject, separator] = message.replaceAll('\r\n', '\n').split('\n');
  if (!header.test(subject))
    return 'Use a Conventional Commit, e.g. feat(search): rank exact titles first';
  if (subject !== subject.trim() || /[.。]$/u.test(subject))
    return 'Remove the trailing space or full stop';
  if (Array.from(subject).some((ch) => ch.charCodeAt(0) < 32)) return 'Use plain text in the subject';
  if (Array.from(subject).length > 72 && !/^(build\(deps\)|ci\(actions\)): /.test(subject))
    return 'Keep the subject within 72 characters';
  if (separator) return 'Leave a blank line before the body';
  return null;
}

function inspect(label, message) {
  const problem = validateMessage(message);
  if (problem) {
    console.error(label + ': ' + problem);
    process.exitCode = 1;
  }
}

function run([mode, file]) {
  if (mode === '--file' && file) {
    const message = execFileSync('git', ['stripspace', '--strip-comments'], {
      input: readFileSync(file),
      encoding: 'utf8',
    });
    return inspect('Commit', message);
  }
  if (mode === '--title') return inspect('Pull request title', process.env.PR_TITLE || '');
  if (mode) throw Error('Expected --file <path>, --title, or no arguments');
  // Empty repositories have no HEAD. Other Git errors must remain visible.
  const head = spawnSync('git', ['rev-parse', '--verify', '--quiet', 'HEAD']);
  if (head.status === 1) return;
  if (head.status !== 0) throw Error('Cannot read Git history');
  const entries = execFileSync('git', ['log', '--no-merges', '-z', '--format=%h%x00%B', 'HEAD'], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  }).split('\0');
  for (let index = 0; index + 1 < entries.length; index += 2)
    inspect(entries[index], entries[index + 1]);
  console.log('Checked', Math.floor(entries.length / 2), 'non-merge commits');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  run(process.argv.slice(2));
