import { readFileSync, existsSync } from 'node:fs';
import { join, posix } from 'node:path';
import { unified } from 'unified';
import parse from 'remark-parse';
import frontmatter from 'remark-frontmatter';
import gfm from 'remark-gfm';
import { visit } from 'unist-util-visit';

const parser = unified().use(parse).use(frontmatter).use(gfm);
function marker(node, type) {
  if (node?.type !== 'html') return;
  return new RegExp('^<!--\\s*' + type + ':\\s*([a-z0-9-]+)\\s*-->$').exec(node.value.trim())?.[1];
}

export function expand(text, english = text) {
  if (!text.includes('<!--')) return text;
  const source = parser.parse(english);
  const blocks = new Map();
  for (const [index, node] of source.children.entries()) {
    const name = marker(node, 'shared');
    if (!name) continue;
    const code = source.children[index + 1];
    if (code?.type !== 'code' || blocks.has(name)) throw Error('Expected one named code block: ' + name);
    blocks.set(name, english.slice(code.position.start.offset, code.position.end.offset));
  }
  const target = english === text ? source : parser.parse(text);
  for (const node of target.children.toReversed()) {
    // Docusaurus' compatibility plugin strips HTML comments before its heading
    // plugin runs. Preserve explicit CommonMark IDs for both HTML and search.
    if (node.type === 'heading') {
      const last = node.children.at(-1);
      const id = last?.type === 'html' && /^<!--\s*#([^\s{}]+?)\s*-->$/.exec(last.value)?.[1];
      if (id)
        text =
          text.slice(0, last.position.start.offset) +
          '{#' +
          id +
          '}' +
          text.slice(last.position.end.offset);
      continue;
    }
    const name = marker(node, 'include');
    if (!name) continue;
    const code = blocks.get(name);
    if (!code) throw Error('Unknown shared snippet: ' + name);
    text = text.slice(0, node.position.start.offset) + code + text.slice(node.position.end.offset);
  }
  return text;
}
export function annotateTables(tree, source) {
  const lines = source.split(/\r?\n/);
  visit(tree, 'table', (table) => {
    const headings = table.children[0].children;
    if (headings.some((cell) => !cell.children.length)) throw Error('Each table column needs a heading');
    const copy = lines[table.position.start.line - 2]?.trim() === '<!-- copy-column -->';
    for (const row of table.children) {
      for (const [i, cell] of row.children.entries()) {
        if (table.align?.[i] === 'right')
          cell.data = { ...cell.data, hProperties: { 'data-compact': 'true' } };
      }
    }
    if (!copy) return;
    if (headings.length !== 2) throw Error('copy-column expects a two-column table');
    table.data = { ...table.data, hProperties: { 'data-reference': 'true' } };
    for (const row of table.children.slice(1)) {
      const cell = row.children[0];
      if (
        row.children.length !== 2 ||
        cell.children.length !== 1 ||
        cell.children[0].type !== 'inlineCode'
      )
        throw Error('Each copy-column row needs a single inline code value');
      const code = cell.children[0];
      code.data = { ...code.data, hProperties: { 'data-copy': code.value } };
    }
  });
}

// A translated note can link to an English-only target. Resolve that path
// against the canonical source tree and keep the current locale in the URL.
export default function annotations() {
  return (tree, file) => {
    const path = String(file.path || file.history?.[0] || '').replaceAll('\\', '/');
    const rel = path.match(
      /(?:^|\/)(?:docs|docusaurus-plugin-content-docs\/current)\/([^/]+\/.+\.mdx?)$/,
    )?.[1];
    if (rel)
      visit(tree, (node) => {
        if (node.type !== 'definition' && node.type !== 'link') return;
        const parts = /^([^:?#]+\.mdx?)([?#].*)?$/.exec(node.url);
        if (!parts || parts[1].startsWith('/')) return;
        const target = posix.join(posix.dirname(rel), parts[1]);
        if (!target.startsWith('../') && existsSync(join(process.cwd(), 'docs', target)))
          node.url = '/docs/' + target.replace(/\.mdx?$/, '') + '/' + (parts[2] ?? '');
      });
    annotateTables(tree, String(file));
  };
}

// Shared code must expand before Docusaurus strips Markdown comments.
export function loader(text, file, track) {
  if (!text.includes('<!--')) return text;
  const relative = file
    .replaceAll('\\', '/')
    .match(/\/docusaurus-plugin-content-docs\/current\/(.+\.mdx?)$/)?.[1];
  if (!relative) return expand(text);
  const source = join(process.cwd(), 'docs', relative);
  track(source);
  return expand(text, readFileSync(source, 'utf8'));
}
