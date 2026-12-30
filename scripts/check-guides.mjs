import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import Slugger from 'github-slugger';
import { load } from 'js-yaml';
import { toString } from 'mdast-util-to-string';
import frontmatter from 'remark-frontmatter';
import gfm from 'remark-gfm';
import parse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { starterFiles, starterGuide } from './new-site.mjs';

const parser = unified().use(parse).use(frontmatter).use(gfm);
const guide = /^(?:[^/]+|maintenance\/.+|\.github\/pull_request_template)\.md$/;
const skill = /^\.agents\/skills\/([^/]+)\/SKILL\.md$/;

export function isGuide(path) {
  return guide.test(path) || skill.test(path);
}

function checkSkill(tree, folder) {
  const [header, ...body] = tree.children;
  if (header?.type !== 'yaml') return 'missing skill front matter';
  let meta;
  try {
    meta = load(header.value);
  } catch {
    return 'invalid skill YAML';
  }
  if (meta?.name !== folder || folder.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(folder))
    return 'skill name must match its lowercase kebab-case folder';
  if (typeof meta.description !== 'string' || !meta.description.trim() || meta.description.length > 1024)
    return 'expected a skill description of 1–1024 characters';
  if (!body.length) return 'missing skill instructions';
}

export function checkGuides(paths, scripts, read) {
  const errors = [];
  const targets = new Set(['.']);
  const headings = new Map();
  const links = [];
  for (const file of paths) {
    targets.add(file);
    for (let dir = posix.dirname(file); dir !== '.'; dir = posix.dirname(dir)) targets.add(dir);
    if (!isGuide(file)) continue;
    const tree = parser.parse(read(file));
    const folder = skill.exec(file)?.[1];
    if (folder) {
      const problem = checkSkill(tree, folder);
      if (problem) errors.push(file + ': ' + problem);
    }
    const slugger = new Slugger();
    const ids = new Set();
    headings.set(file, ids);
    visit(tree, (node) => {
      const from = file + ':' + node.position.start.line;
      if (node.type === 'heading') ids.add(slugger.slug(toString(node)));
      if (['link', 'image', 'definition'].includes(node.type) && !/^(https?:|mailto:)/i.test(node.url))
        links.push({ file, from, url: node.url });
      if (node.type === 'inlineCode' || node.type === 'code')
        for (const [, script] of node.value.matchAll(/\bnpm run ([\w:-]+)/g))
          if (!Object.hasOwn(scripts, script)) errors.push(from + ' unknown script ' + script);
    });
  }
  for (const { file, from, url } of links) {
    const [raw, fragment] = url.split('#');
    const path = decodeURIComponent(raw.split('?')[0]);
    const target = path ? posix.join(posix.dirname(file), path).replace(/\/$/, '') : file;
    if (path.startsWith('/') || !targets.has(target)) errors.push(from + ' missing local path ' + url);
    else if (fragment && headings.has(target) && !headings.get(target).has(decodeURIComponent(fragment)))
      errors.push(from + ' missing heading ' + url);
  }
  return { count: headings.size, errors };
}

export function verifyGuides(paths, root = '.') {
  const read = (file) => readFileSync(join(root, file), 'utf8');
  const { scripts } = JSON.parse(read('package.json'));
  const { errors, count } = checkGuides(paths, scripts, read);
  // A source-only section can be the only target of an otherwise valid link.
  const starter = starterFiles(read('scripts/starter.txt'));
  const available = new Set(paths);
  for (const path of starter)
    if (!available.has(path)) errors.push('scripts/starter.txt: missing ' + path);
  if (!errors.length) {
    const shared = checkGuides(starter, scripts, (path) => starterGuide(path, read(path)));
    errors.push(...shared.errors.map((error) => 'New site: ' + error));
  }
  if (errors.length) throw Error(errors.join('\n'));
  console.log('Checked', count, 'guides and skills and the new site links');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
    .split('\0')
    .filter((file) => file && existsSync(file));
  verifyGuides(paths);
}
