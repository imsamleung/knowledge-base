import { execFileSync } from 'node:child_process';
import { lstatSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outputs = ['.docusaurus', '.generated', 'build', 'playwright-report', 'test-results'];
export function clean(root, dryRun) {
  const detected = outputs.filter((name) => {
    const stat = lstatSync(join(root, name), { throwIfNoEntry: false });
    if (!stat) return false;
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('Refusing unexpected output: ' + name);
    return true;
  });
  if (detected.length) {
    const tracked = execFileSync('git', ['ls-files', '--', ...detected], {
      cwd: root,
      encoding: 'utf8',
    });
    if (tracked) throw Error('Refusing to remove tracked output files');
  }
  if (!dryRun) for (const path of detected) rmSync(join(root, path), { recursive: true, maxRetries: 2 });
  return detected;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--dry-run')) throw Error('Expected only --dry-run');
  const dryRun = args.includes('--dry-run');
  const detected = clean(process.cwd(), dryRun);
  console.log(dryRun ? 'Would remove' : 'Removed', detected.join(', ') || 'nothing');
}
