import { mkdirSync, writeFileSync, existsSync, lstatSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { article, checkId, compile, docRoot, json, kinds, locales, read } from './library.mjs';

const [op, first, second] = process.argv.slice(2);
const outline = {
  concept: ['Model', 'Mechanism', 'Example', 'Trade-offs and limits'],
  'how-to': ['Outcome', 'Before you start', 'Steps', 'Check the result'],
  reference: ['Interface', 'Options', 'Examples', 'Limits'],
  tutorial: ['Goal', 'Set up', 'Try it', 'Check your work'],
  lab: ['Question', 'Inputs', 'Run', 'Interpret the result', 'Limits'],
};

function draft(kind, title) {
  if (!kinds.includes(kind) || !title?.trim()) throw Error('Choose a kind and a non-empty title');
  return (
    '---\ntitle: ' +
    JSON.stringify(title) +
    '\nkind: ' +
    kind +
    '\ndraft: true\n---\n\n<!-- draft -->\n\n' +
    outline[kind]
      .map((heading) => '## ' + heading + ' {#' + heading.toLowerCase().replaceAll(' ', '-') + '}')
      .join('\n\n') +
    '\n'
  );
}

function save(file, text, exclusive = true) {
  let part = '';
  for (const segment of file.split('/')) {
    part = join(part, segment);
    if (existsSync(part) && lstatSync(part).isSymbolicLink())
      throw Error('Refusing a symbolic link: ' + part);
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text, { flag: exclusive ? 'wx' : 'w' });
  console.log(file);
}

if (op === 'check') {
  const data = compile();
  console.log(
    'Public notes:',
    data.libraries.en.notes.length,
    '· Built article routes:',
    data.routes.length,
  );
  for (const [locale, report] of Object.entries(data.translations)) {
    for (const [key, list] of Object.entries(report))
      if (list.length) {
        console.log(locale, key, list.join(', '));
        if (first === '--strict') process.exitCode = 1;
      }
  }
} else if (op === 'links') {
  const { libraries } = compile();
  for (const [locale, library] of Object.entries(libraries)) {
    const incoming = new Set();
    let edges = 0;
    for (const note of library.notes) {
      const targets = new Set([...note.related, ...note.prerequisites, ...note.links]);
      targets.delete(note.id);
      for (const target of targets) incoming.add(target);
      edges += targets.size;
      if (first === '--list' && targets.size) console.log(locale, note.id, '→', [...targets].join(', '));
    }
    const isolated = library.notes.filter((note) => !incoming.has(note.id));
    console.log(locale, edges, 'links,', isolated.length, 'without incoming links');
    if (first === '--list' && isolated.length) console.log(isolated.map((note) => note.id).join(', '));
  }
} else if (op === '--preview') {
  console.log(draft(first, 'Title'));
} else if (op === 'translate' || op === 'record') {
  const locale = first;
  if (!locales.includes(locale) || locale === 'en' || !second)
    throw Error('Choose zh-Hant or zh-Hans and a source ID');
  const id = second.replace(/^docs\//, '').replace(/\.mdx?$/, '');
  checkId(id);
  const name = id + (existsSync('docs/' + id + '.mdx') ? '.mdx' : '.md');
  const original = 'docs/' + name;
  const source = article(original);
  if (op === 'translate') {
    if (existsSync(docRoot(locale) + '/' + name)) throw Error('A translation already exists');
    save('i18n/' + locale + '/drafts/' + name, read(original));
  } else {
    if (!existsSync(docRoot(locale) + '/' + name) || source.meta.draft)
      throw Error('Review a published translation first');
    compile();
    const file = 'i18n/' + locale + '/source-hashes.json';
    const entries = { ...json(file), [name]: source.hash };
    save(file, JSON.stringify(entries, Object.keys(entries).sort(), 2) + '\n', false);
  }
} else if (kinds.includes(op) && first && second) {
  checkId(first);
  if (existsSync('docs/' + first + '.mdx')) throw Error('This ID is in use');
  save('docs/' + first + '.md', draft(op, second));
} else {
  console.log(
    'npm run note -- <' +
      kinds.join('|') +
      '> <topic/slug> "<title>"\n' +
      'npm run note -- --preview <kind>\nnpm run note -- check [--strict]\n' +
      'npm run check:links -- --list\n' +
      'npm run note -- <translate|record> <zh-Hant|zh-Hans> <topic/slug>',
  );
  if (op !== '--help') process.exitCode = 1;
}
