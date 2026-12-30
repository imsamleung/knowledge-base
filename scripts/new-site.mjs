import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const manifest = 'scripts/starter.txt';
const git = (cwd, ...args) => execFileSync('git', args, { cwd, maxBuffer: 16 * 1024 * 1024 });
const text = (cwd, ...args) =>
  git(cwd, ...args)
    .toString('utf8')
    .trim();
const json = (value) => JSON.stringify(value, null, 2) + '\n';

export function starterFiles(list) {
  const files = list.trim().split(/\r?\n/);
  for (const name of files) {
    const parts = name.split('/');
    if (
      !/^[a-zA-Z0-9@._/-]+$/.test(name) ||
      parts.some((p) => ['', '.', '..', '.git'].includes(p.toLowerCase()))
    )
      throw Error('Invalid starter path: ' + name);
    if (/^\.(?:agents|codex)\//i.test(name))
      throw Error('Keep project-specific agent settings out of the starter: ' + name);
    if (
      /^(?:docs|blog|examples|build|dist|node_modules|src\/labs)\//.test(name) &&
      name !== 'docs/.gitkeep'
    )
      throw Error('Keep content out of the starter: ' + name);
    if (
      name.startsWith('i18n/') &&
      !/^i18n\/zh-Han[st]\/(?:code\.json|docusaurus-theme-classic\/navbar\.json|docusaurus-plugin-content-docs\/current\/\.gitkeep)$/.test(
        name,
      )
    )
      throw Error('Only translated controls belong in the starter: ' + name);
  }
  if (new Set(files).size !== files.length) throw Error('Duplicate starter path');
  return files;
}

// Keep setup prompts and local skill references in the source project.
export function starterGuide(file, markdown) {
  if (file !== 'maintenance/DESIGN.md' && file !== 'AGENTS.md') return markdown;
  const shared = [];
  let sourceOnly = false;
  for (const line of markdown.split('\n')) {
    const marker = line.trim();
    if (marker === '<!-- source-only:start -->') {
      if (sourceOnly) throw Error('Nested source-only section in ' + file);
      sourceOnly = true;
    } else if (marker === '<!-- source-only:end -->') {
      if (!sourceOnly) throw Error('Unexpected source-only end in ' + file);
      sourceOnly = false;
    } else if (!sourceOnly) shared.push(line);
  }
  if (sourceOnly) throw Error('Unclosed source-only section in ' + file);
  return shared.join('\n');
}

export function createSite(source, output, title) {
  if (process.env.GIT_DIR || process.env.GIT_WORK_TREE || process.env.GIT_INDEX_FILE)
    throw Error('Run this command outside a Git hook');
  if (!output || !title?.trim() || /[\r\n]/.test(title))
    throw Error('Usage: npm run new:site -- ../field-notes "Field Notes"');
  const base = realpathSync(source);
  const name = basename(resolve(output));
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) throw Error('Choose a lowercase kebab-case folder name');
  const destination = join(realpathSync(dirname(resolve(output))), name);
  const rel = relative(base, destination);
  if (!(rel === '..' || rel.startsWith('..' + sep)))
    throw Error('Choose a new folder outside this project');
  const revision = text(base, 'rev-parse', '--verify', 'HEAD');
  const names = starterFiles(text(base, 'show', revision + ':' + manifest));
  const tree = new Map(
    git(base, 'ls-tree', '-r', '-z', revision)
      .toString()
      .split('\0')
      .map((line) => {
        const [info, path] = line.split('\t');
        return [path, info.split(' ')];
      }),
  );
  // Read one committed snapshot. A dirty checkout, new notes and ignored files never enter the copy.
  const files = new Map();
  for (const item of names) {
    const [mode, type, oid] = tree.get(item) ?? [];
    if (type !== 'blob' || !['100644', '100755'].includes(mode))
      throw Error('Missing or unsafe starter file: ' + item);
    files.set(item, git(base, 'cat-file', 'blob', oid));
  }
  const site = JSON.parse(files.get('site.json'));
  const pkg = JSON.parse(files.get('package.json'));
  const lock = JSON.parse(files.get('package-lock.json'));
  if (name === site.storage || name === pkg.name)
    throw Error('Choose a distinct site name and storage key');
  const project = site.repository.split('/')[1];
  for (const [file, content] of files) {
    if (!file.endsWith('.md')) continue;
    let copy = starterGuide(file, content.toString())
      .replaceAll(':4317/' + project + '/', ':4317/' + name + '/')
      .replaceAll('`' + site.storage + '-v1`', '`' + name + '-v1`')
      .replaceAll('`' + site.storage + '-locale-position`', '`' + name + '-locale-position`');
    if (/^README(\.zh-Han[st])?\.md$/.test(file)) {
      const heading = title.trim().replace(/([\\*_[\]<>])/g, '\\$1');
      copy = copy.replace(/^# .+$/m, () => '# ' + heading);
    }
    files.set(file, copy);
  }
  site.title = title.trim();
  site.storage = name;
  site.repository = 'local/' + name;
  pkg.name = lock.name = lock.packages[''].name = name;
  pkg.description = site.title + ' · Trilingual Docusaurus notes';
  files.set('site.json', json(site));
  files.set('package.json', json(pkg));
  files.set('package-lock.json', json(lock));
  // mkdir is exclusive. Never merge into an existing tree or delete a failed copy.
  mkdirSync(destination);
  for (const [item, contents] of files) {
    const target = join(destination, item);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, contents, { flag: 'wx' });
    if (tree.get(item)[0] === '100755') chmodSync(target, 0o755);
  }
  git(destination, 'init', '--quiet', '--initial-branch=main');
  return destination;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = createSite('.', ...process.argv.slice(2));
  console.log('Created', folder, 'with an empty main branch. No remote or dependencies installed.');
  console.log('Edit site.json, then run npm ci --ignore-scripts and npm run verify in the new folder.');
}
